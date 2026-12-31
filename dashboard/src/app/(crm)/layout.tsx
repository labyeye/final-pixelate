import { Sidebar } from "@/components/layout/sidebar";
import { MobileHeader } from "@/components/layout/header";
import { AuthProvider } from "@/hooks/use-auth";
import { ActionModal } from "@/components/ui/action-modal";
import { SendFlowModal } from "@/components/ui/send-flow-modal";
import { ClientPortalWrapper } from "@/components/layout/client-portal-wrapper";

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ClientPortalWrapper>{children}</ClientPortalWrapper>
      <ActionModal />
      <SendFlowModal />
    </AuthProvider>
  );
}
