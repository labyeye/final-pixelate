import { getServiceList } from "@/lib/cached-data";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { planRows } from "@/lib/plan-shoots";
import { requireRole } from "@/lib/require-auth";

export async function GET(request: Request) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;

  try {
    const db = await getDb();
    const [clients, projects, teamMembers, inventory, services, teamTemplates, plans] =
      await Promise.all([
        db.collection("clients")
          .find({}, { projection: { name: 1, logo: 1 } })
          .sort({ name: 1 })
          .toArray(),
        db.collection("projects")
          .find({}, { projection: { title: 1, clientId: 1, client: 1, status: 1 } })
          .sort({ createdAt: -1 })
          .toArray(),
        // no avatars: they are base64 (MBs in all) and the team picker does not show them
        db.collection("users")
          .find(
            { jobRole: { $exists: true, $ne: "" } },
            { projection: { name: 1, jobRole: 1, phone: 1, mobile: 1, whatsapp: 1 } },
          )
          .sort({ name: 1 })
          .toArray(),
        db.collection("inventory")
          .find(
            { quantityAvailable: { $gt: 0 } },
            {
              projection: {
                itemName: 1,
                category: 1,
                quantityAvailable: 1,
                unit: 1,
              },
            },
          )
          .sort({ itemName: 1 })
          .toArray(),
        getServiceList(),
        db.collection("whatsapp_templates")
          .find({ name: { $in: ["shoot_assigned_team", "shoot_unassigned_team"] } }, { projection: { name: 1, status: 1 } })
          .toArray(),
        planRows(db),
      ]);

    return NextResponse.json({
      plans,
      teamTemplates: teamTemplates.map((t) => ({ name: String(t.name), status: String(t.status || "") })),
      clients: clients.map((client) => ({
        id: String(client._id),
        name: String(client.name || "Unnamed client"),
        logo: String(client.logo || ""),
      })),
      projects: projects.map((project) => ({
        id: String(project._id),
        title: String(project.title || "Untitled project"),
        clientId: String(project.clientId ?? project.client ?? ""),
        status: String(project.status || ""),
      })),
      teamMembers: teamMembers.map((member) => ({
        id: String(member._id),
        name: String(member.name || "Team member"),
        jobRole: String(member.jobRole || ""),
        hasPhone: !!(member.phone || member.mobile || member.whatsapp),
      })),
      inventory: inventory.map((item) => ({
        id: String(item._id),
        itemName: String(item.itemName || "Inventory item"),
        category: String(item.category || ""),
        quantityAvailable: Number(item.quantityAvailable || 0),
        unit: String(item.unit || "pcs"),
      })),
      services: services.map((service) => ({
        id: String(service._id),
        name: String(service.name || ""),
        hsnCode: String(service.hsnCode || ""),
        price: Number(service.price ?? service.basePrice ?? 0),
      })),
    });
  } catch (error) {
    console.error("GET /api/bookings/options failed:", error);
    return NextResponse.json(
      { error: "Failed to load booking options" },
      { status: 500 },
    );
  }
}
