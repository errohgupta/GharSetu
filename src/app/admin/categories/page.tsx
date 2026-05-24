"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ChevronUp,
  ChevronDown,
  Package,
  Hash,
  Building2,
  Car,
  Smartphone,
  Sofa,
  Shirt,
  Briefcase,
  Wrench,
  BookOpen,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { staggerContainer, staggerItem } from "@/lib/motion";

const ICON_MAP: Record<string, LucideIcon> = {
  Building2,
  Car,
  Smartphone,
  Sofa,
  Shirt,
  Briefcase,
  Wrench,
  BookOpen,
};
import { cn, slugify } from "@/lib/utils";
import toast from "react-hot-toast";
import { useAuth } from "@/lib/auth-context";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import EmptyState from "@/components/ui/EmptyState";
import {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  addActivityLog,
} from "@/lib/api-client";
import type { Category } from "@/types";

interface CategoryForm {
  name: string;
  nameHi: string;
  slug: string;
  icon: string;
  description: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryForm = {
  name: "",
  nameHi: "",
  slug: "",
  icon: "",
  description: "",
  isActive: true,
};

export default function ManageCategories() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const refresh = () => {
    getAllCategories().then(setCategories).catch(() => toast.error("Failed to load categories"));
  };

  useEffect(() => {
    refresh();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      nameHi: cat.nameHi,
      slug: cat.slug,
      icon: cat.icon,
      description: cat.description,
      isActive: cat.isActive,
    });
    setShowForm(true);
  };

  const handleNameChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: editingId ? prev.slug : slugify(value),
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    try {
      if (editingId) {
        await updateCategory(editingId, { ...form });
        await addActivityLog({ action: "update", entity: "category", entityName: form.name, details: "Category updated", performedBy: user?.name || "Admin" });
      } else {
        await createCategory({
          name: form.name,
          nameHi: form.nameHi,
          slug: form.slug || slugify(form.name),
          icon: form.icon,
          description: form.description,
          isActive: form.isActive,
          order: 0,
        });
        await addActivityLog({ action: "create", entity: "category", entityName: form.name, details: "Category created", performedBy: user?.name || "Admin" });
      }
      refresh();
      setShowForm(false);
    } catch { /* api-client already shows toast */ }
  };

  const handleToggleActive = async (cat: Category) => {
    try {
      await updateCategory(cat.id, { isActive: !cat.isActive });
      await addActivityLog({ action: "update", entity: "category", entityName: cat.name, details: `Category ${cat.isActive ? "deactivated" : "activated"}`, performedBy: user?.name || "Admin" });
      refresh();
    } catch { /* api-client already shows toast */ }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory(deleteTarget.id);
      await addActivityLog({ action: "delete", entity: "category", entityName: deleteTarget.name, details: "Category deleted", performedBy: user?.name || "Admin" });
      refresh();
      setDeleteTarget(null);
    } catch { /* api-client already shows toast */ }
  };

  const handleReorder = async (catId: string, direction: "up" | "down") => {
    try {
      const res = await fetch("/api/categories/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catId, direction }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.error || "Failed to reorder");
        return;
      }
      refresh();
    } catch {
      toast.error("Failed to reorder category");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-h2 text-navy-900 dark:text-navy-100">Categories</h1>
          <p className="text-body-sm text-navy-500 dark:text-navy-400 mt-1">Manage listing categories</p>
        </div>
        <Button icon={<Plus />} onClick={openAddModal}>Add Category</Button>
      </div>

      {/* Grid */}
      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
      >
        {categories.map((cat) => (
          <motion.div
            key={cat.id}
            variants={staggerItem}
            className={cn(
              "card-interactive p-5",
              !cat.isActive && "opacity-60"
            )}
          >
            <div className="flex items-start justify-between">
              <div className="w-11 h-11 rounded-xl bg-accent-500/10 dark:bg-accent-500/20 flex items-center justify-center">
                {(() => { const Icon = ICON_MAP[cat.icon] || Package; return <Icon size={20} className="text-accent-600 dark:text-accent-400" />; })()}
              </div>
              <div className="flex items-center gap-1">
                {categories.indexOf(cat) > 0 && (
                  <button
                    onClick={() => handleReorder(cat.id, "up")}
                    className="p-1.5 rounded-lg text-navy-400 hover:bg-navy-100 hover:text-navy-600 dark:text-navy-500 dark:hover:bg-navy-800 dark:hover:text-navy-300 transition-colors"
                    title="Move up"
                  >
                    <ChevronUp size={15} />
                  </button>
                )}
                {categories.indexOf(cat) < categories.length - 1 && (
                  <button
                    onClick={() => handleReorder(cat.id, "down")}
                    className="p-1.5 rounded-lg text-navy-400 hover:bg-navy-100 hover:text-navy-600 dark:text-navy-500 dark:hover:bg-navy-800 dark:hover:text-navy-300 transition-colors"
                    title="Move down"
                  >
                    <ChevronDown size={15} />
                  </button>
                )}
                <button
                  onClick={() => handleToggleActive(cat)}
                  className={cn(
                    "p-1.5 rounded-lg transition-colors",
                    cat.isActive
                      ? "text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                      : "text-navy-400 hover:bg-navy-100 dark:text-navy-500 dark:hover:bg-navy-800"
                  )}
                  title={cat.isActive ? "Deactivate" : "Activate"}
                >
                  {cat.isActive ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                </button>
                <button
                  onClick={() => openEditModal(cat)}
                  className="p-1.5 rounded-lg text-navy-400 hover:bg-navy-100 hover:text-navy-600 dark:text-navy-500 dark:hover:bg-navy-800 dark:hover:text-navy-300 transition-colors"
                  title="Edit"
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => setDeleteTarget(cat)}
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-50 hover:text-rose-600 dark:text-rose-500 dark:hover:bg-rose-900/30 transition-colors"
                  title="Delete"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <div className="mt-3">
              <h3 className="text-body-sm font-semibold text-navy-900 dark:text-navy-100">{cat.name}</h3>
              <p className="text-caption text-navy-500 dark:text-navy-400">{cat.nameHi}</p>
            </div>

            <div className="mt-2 flex items-center gap-2 text-caption text-navy-400 dark:text-navy-500">
              <span className="flex items-center gap-1"><Hash size={11} /> {cat.slug}</span>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-caption text-navy-500 dark:text-navy-400">
                {(cat.listingsCount || 0).toLocaleString("en-IN")} listings
              </span>
              <Badge variant={cat.isActive ? "success" : "default"} size="sm">
                {cat.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>

            {cat.description && (
              <p className="mt-2 text-caption text-navy-400 dark:text-navy-500 line-clamp-2">
                {cat.description}
              </p>
            )}
          </motion.div>
        ))}
      </motion.div>

      {categories.length === 0 && (
        <EmptyState
          icon={<Package size={40} className="text-navy-300 dark:text-navy-600" />}
          title="No categories found"
          description="Create your first category to get started."
          action={<Button icon={<Plus />} onClick={openAddModal}>Add Category</Button>}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingId ? "Edit Category" : "Add Category"} mobileSheet>
        <div className="space-y-4">
          <Input
            label="Name"
            placeholder="e.g. Real Estate"
            value={form.name}
            onChange={(e) => handleNameChange(e.target.value)}
          />
          <Input
            label="Name (Hindi)"
            placeholder="e.g. \u0930\u093F\u092F\u0932 \u090F\u0938\u094D\u091F\u0947\u091F"
            value={form.nameHi}
            onChange={(e) => setForm((f) => ({ ...f, nameHi: e.target.value }))}
          />
          <Input
            label="Slug"
            placeholder="auto-generated-from-name"
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
            helperText="Auto-generated from name. Edit if needed."
          />
          <Input
            label="Icon"
            placeholder="Lucide icon name, e.g. Building2"
            value={form.icon}
            onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
            helperText="Enter a lucide-react icon name"
          />
          <div className="w-full space-y-1.5">
            <label className="block text-body-sm font-medium text-navy-800 dark:text-navy-200">Description</label>
            <textarea
              className="block w-full rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-900 px-3.5 py-2.5 text-body-sm text-navy-900 dark:text-navy-100 placeholder:text-navy-400 dark:placeholder:text-navy-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500 dark:focus:border-accent-400 transition-colors"
              rows={2}
              placeholder="Brief category description"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
              className={cn(
                "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                form.isActive ? "bg-accent-500" : "bg-navy-300 dark:bg-navy-600"
              )}
            >
              <span
                className={cn(
                  "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                  form.isActive ? "translate-x-6" : "translate-x-1"
                )}
              />
            </button>
            <span className="text-body-sm text-navy-700 dark:text-navy-300">{form.isActive ? "Active" : "Inactive"}</span>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editingId ? "Update" : "Create"}</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Category" mobileSheet>
        <div className="space-y-4">
          <p className="text-body-sm text-navy-600 dark:text-navy-300">
            Are you sure you want to delete <span className="font-semibold">&quot;{deleteTarget?.name}&quot;</span>? All associated listings may be affected.
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
