"use client";

import { optimisticRemove } from "@/lib/optimistic";
import { TableRowsSkeleton } from "@/components/ui/skeletons";
import { apiFetch } from "@/lib/api-fetch";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Copy, Trash2 } from "lucide-react";
import { RowAction } from "@/components/ui/row-action";
import { askConfirm, showResult, wasCancelled } from "@/lib/action-flow";

type BlogPost = {
  id: number;
  title: string;
  category?: string;
  excerpt?: string;
  content?: string;
  image?: string;
  createdAt: string;
};

export default function BlogsAdminPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const { toast } = useToast();
  const [title, setTitle] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [excerpt, setExcerpt] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [imagePreview, setImagePreview] = useState<string>("");
  const [importText, setImportText] = useState<string>("");
  const [serverPosts, setServerPosts] = useState<BlogPost[]>([]);
  const [ready, setReady] = useState(false); // first load finished

  useEffect(() => {
    const raw = localStorage.getItem("pn_posts");
    if (raw) {
      try {
        setPosts(JSON.parse(raw));
      } catch (e) {}
    }

    (async () => {
      try {
        const res = await apiFetch("/api/blogs");
        if (res.ok) {
          const data = await res.json();
          setServerPosts(Array.isArray(data) ? data : []);
        }
      } catch (e) {}
      setReady(true);
    })();
  }, []);

  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  function persist(p: BlogPost[]) {
    localStorage.setItem("pn_posts", JSON.stringify(p));
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setImagePreview(String(r.result));
    r.readAsDataURL(f);
  }

  async function addPost() {
    if (!title) return showResult(false, "title required");
    const newPost: BlogPost = {
      id: Date.now(),
      title,
      category,
      excerpt,
      content,
      image: imagePreview,
      createdAt: new Date().toISOString(),
    };

    const API_BASE =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
        ? "https://backend.pixelatenest.com"
        : "";
    try {
      const res = await apiFetch(API_BASE + "/api/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPost),
      });
      if (wasCancelled(res)) return;
      if (res.ok) {
        const saved = await res.json();

        const toUse = { ...newPost, ...saved };
        const p = [toUse, ...posts];
        setPosts(p);
        persist(p);
        setTitle("");
        setCategory("");
        setExcerpt("");
        setContent("");
        setImagePreview("");
        return;
      }
    } catch (e) {}

    const p = [newPost, ...posts];
    setPosts(p);
    persist(p);
    setTitle("");
    setCategory("");
    setExcerpt("");
    setContent("");
    setImagePreview("");
    showResult(false, "Saved locally (server unreachable).");
  }

  function removePost(id: number) {
    (async () => {
      const API_BASE =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1"
          ? "https://backend.pixelatenest.com"
          : "";
      try {
        const res = await apiFetch(`${API_BASE}/api/blogs/${id}`, {
          method: "DELETE",
        });
        if (wasCancelled(res)) return;
        if (res.ok) {
          const p = posts.filter((x) => x.id !== id);
          setPosts(p);
          persist(p);
          return;
        }
      } catch (e) {}

      const p = posts.filter((x) => x.id !== id);
      setPosts(p);
      persist(p);
    })();
  }

  async function publishLocalPosts() {
    const raw = localStorage.getItem("pn_posts");
    if (!raw) return showResult(false, "No local posts found");
    let local: BlogPost[] = [];
    try {
      local = JSON.parse(raw);
    } catch (e) {
      return showResult(false, "Invalid local posts JSON");
    }
    if (!local.length) return showResult(false, "No local posts to publish");

    const API_BASE =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
        ? "https://backend.pixelatenest.com"
        : "";
    const published: BlogPost[] = [...posts];
    for (const post of local) {
      try {
        const res = await apiFetch(API_BASE + "/api/blogs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(post),
        });
        if (wasCancelled(res)) return;
        if (res.ok) {
          const saved = await res.json();
          published.unshift({ ...post, ...saved });
        } else {
          published.unshift(post);
        }
      } catch (e) {
        published.unshift(post);
      }
    }
    setPosts(published);
    persist(published);
    showResult(true, "Publish attempt finished. Check public site or API to confirm.");
  }

  async function importJsonAndPublish() {
    if (!importText) return showResult(false, "Paste JSON into the import box first");
    let parsed: BlogPost[] | BlogPost;
    try {
      parsed = JSON.parse(importText);
    } catch (e) {
      return showResult(false, "Invalid JSON");
    }
    const arr: BlogPost[] = Array.isArray(parsed) ? parsed : [parsed];
    const API_BASE =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
        ? "https://backend.pixelatenest.com"
        : "";
    const published: BlogPost[] = [...posts];
    for (const post of arr) {
      try {
        const res = await apiFetch(API_BASE + "/api/blogs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(post),
        });
        if (wasCancelled(res)) return;
        if (res.ok) {
          const saved = await res.json();
          published.unshift({ ...post, ...saved });
        } else {
          published.unshift(post);
        }
      } catch (e) {
        published.unshift(post);
      }
    }
    setPosts(published);
    persist(published);
    setImportText("");
    showResult(true, "Import finished. Check public site or API to confirm.");
  }

  return (
    <div className="p-8">
      <h2 className="text-2xl font-bold mb-4">Blogs Management</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <div className="mb-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className="w-full p-3 rounded-md bg-background border"
            />
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="p-3 rounded-md bg-background border"
            />
            <input
              type="file"
              onChange={handleFile}
              className="p-3 rounded-md bg-background border"
            />
          </div>
          <div className="mb-4">
            <textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Excerpt"
              className="w-full p-3 rounded-md bg-background border"
              rows={3}
            />
          </div>
          <div className="mb-4">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Content (HTML allowed)"
              className="w-full p-3 rounded-md bg-background border"
              rows={8}
            />
          </div>
          <div className="flex gap-3">
            <Button onClick={addPost}>Add Post</Button>
          </div>
        </div>
        <aside className="p-4 bg-muted rounded-md">
          <h3 className="font-bold mb-2">Preview</h3>
          {imagePreview ? (
            <img src={imagePreview} alt="preview" className="w-full mb-2" />
          ) : (
            <div className="mb-2 text-sm text-muted">No image</div>
          )}
          <div className="font-bold">{title || "Title goes here"}</div>
          <div className="text-sm text-muted mb-2">{category}</div>
          <div className="text-sm">{excerpt}</div>
        </aside>
      </div>

      <div className="mt-8">
        <h3 className="font-bold mb-2">Existing Posts</h3>
        <div className="space-y-6">
          <div>
            <h4 className="font-bold mb-2">Server posts</h4>
            <div className="overflow-x-auto">
              <table className="app-table w-full text-left">
                <thead>
                  <tr>
                    <th className="px-2 py-1">Title</th>
                    <th className="px-2 py-1">Category</th>
                    <th className="px-2 py-1">Created</th>
                    <th className="px-2 py-1">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {!ready && <TableRowsSkeleton cols={4} />}
                  {serverPosts.map((sp) => (
                    <tr key={(sp as any)._id || sp.id} className="border-t">
                      <td className="px-2 py-2">{sp.title}</td>
                      <td className="px-2 py-2">{sp.category || "-"}</td>
                      <td className="px-2 py-2">
                        {sp.createdAt
                          ? new Date(sp.createdAt).toLocaleString()
                          : "-"}
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex gap-2">
                          <RowAction
                            icon={Copy}
                            label="Copy JSON"
                            onClick={() => {
                              navigator.clipboard?.writeText(
                                JSON.stringify(sp),
                              );
                              toast({
                                title: "Copied",
                                description: "Post JSON copied to clipboard.",
                              });
                            }}
                          />
                          {isAdmin ? (
                            <RowAction
                              icon={Trash2}
                              label="Delete"
                              tone="danger"
                              onClick={async () => {
                                if ((await askConfirm("Delete server post?")))
                                  optimisticRemove(
                                    setServerPosts,
                                    (x) => ((x as any)._id || x.id) === ((sp as any)._id || sp.id),
                                    () => apiFetch("/api/blogs/" + ((sp as any)._id || sp.id), { method: "DELETE" }),
                                  ).catch((e) => toast({ title: "Post not deleted", description: e.message, variant: "destructive" }));
                              }}
                            />
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="font-bold mb-2">Local posts</h4>
            <div className="space-y-2">
              {posts.map((p: BlogPost) => (
                <div
                  key={p.id}
                  className="p-3 bg-background rounded-md flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <img loading="lazy" decoding="async"
                      src={p.image || "/favicon.ico"}
                      alt=""
                      className="w-16 h-12 object-cover"
                    />
                    <div>
                      <div className="font-bold">{p.title}</div>
                      <div className="text-sm text-muted">
                        {p.category} · {new Date(p.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <RowAction
                      icon={Copy}
                      label="Copy JSON"
                      onClick={() => {
                        navigator.clipboard?.writeText(JSON.stringify(p));
                        showResult(true, "Copied post JSON to clipboard");
                      }}
                    />
                    {isAdmin ? (
                      <RowAction icon={Trash2} label="Delete" tone="danger" onClick={() => removePost(p.id)} />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="font-bold mb-2">Publish / Import</h3>
        <div className="mb-4">
          <button className="mr-2" onClick={publishLocalPosts}>
            Publish Local Posts to Server
          </button>
          <span className="text-sm text-muted">
            (Attempts to POST any localStorage posts to the dashboard API)
          </span>
        </div>
        <div className="mb-4">
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste post JSON or an array of posts here"
            className="w-full p-3 rounded-md bg-background border"
            rows={6}
          />
        </div>
        <div>
          <button onClick={importJsonAndPublish}>Import & Publish</button>
        </div>
      </div>
    </div>
  );
}
