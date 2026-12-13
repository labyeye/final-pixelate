"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { PhotoField } from "@/components/ui/photo-field";
import type { User } from "@/lib/models";
import { apiFetch } from "@/lib/api-fetch";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.union([z.literal("admin"), z.literal("staff")]),
  password: z.string().min(6).optional(),
});

type Props = {
  isOpen: boolean;
  setIsOpen: (v: boolean) => void;
  initialValues: User;
  onSave: (update: Partial<User>) => Promise<void> | void;
};

export default function EditUserDialog({
  isOpen,
  setIsOpen,
  initialValues,
  onSave,
}: Props) {
  const { toast } = useToast();
  const [avatar, setAvatar] = React.useState((initialValues as any).avatar || "");
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initialValues.name || "",
      email: initialValues.email || "",
      role: (initialValues.role as any) || "staff",
      password: "",
    },
  });

  React.useEffect(() => {
    setAvatar((initialValues as any).avatar || "");
  }, [initialValues]);


  async function handleSubmit(values: z.infer<typeof schema>) {
    const update: any = {
      name: values.name,
      email: values.email,
      role: values.role,
      avatar,
    };
    if (values.password) update.password = values.password;
    await onSave(update);
    form.reset();
    setIsOpen(false);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <div />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Edit User</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-4"
          >
            <PhotoField value={avatar} onChange={setAvatar} name={form.watch("name")} />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="name@company.com" type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Role</FormLabel>
                  <FormControl>
                    <select {...field} className="w-full border p-2">
                      <option value="staff">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Password (leave blank to keep)</FormLabel>
                  <FormControl>
                    <Input placeholder="Minimum 6 characters" type="password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" className="w-full">
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
