import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import {
  getProducts,
  batchUpsertProducts,
  deleteProduct,
  Product,
} from "@/api/products";
import { Plus, Save, Trash2, X } from "lucide-react";

const PRESET_CATEGORIES = ["Krpe", "Jelkice"];
const CUSTOM_CATEGORY_VALUE = "__custom__";

interface EditableProductRow {
  rowId: string;
  key: string;
  name: string;
  category: string;
  price: string;
  isNew: boolean;
  isCustomCategory: boolean;
}

const toEditableRow = (p: Product): EditableProductRow => ({
  rowId: `existing-${p.key}`,
  key: p.key,
  name: p.name ?? "",
  category: p.category ?? "",
  price: String(p.price ?? 0),
  isNew: false,
  isCustomCategory:
    Boolean(p.category) && !PRESET_CATEGORIES.includes(p.category ?? ""),
});

const createBlankRow = (index: number): EditableProductRow => ({
  rowId: `new-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
  key: "",
  name: "",
  category: "Krpe",
  price: "0",
  isNew: true,
  isCustomCategory: false,
});

const Products = () => {
  const [savedProducts, setSavedProducts] = useState<Product[]>([]);
  const [rows, setRows] = useState<EditableProductRow[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const { isAdmin } = useAuth();

  const loadProducts = async () => {
    try {
      setIsLoading(true);
      const data = await getProducts();
      setSavedProducts(data);
      setRows(data.map(toEditableRow));
    } catch (error) {
      console.error("Failed to fetch products:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load products",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(PRESET_CATEGORIES);
    rows.forEach((r) => {
      if (r.category.trim()) set.add(r.category.trim());
    });
    return Array.from(set);
  }, [rows]);

  const savedByKey = useMemo(() => {
    const map = new Map<string, Product>();
    savedProducts.forEach((p) => map.set(p.key, p));
    return map;
  }, [savedProducts]);

  const isRowDirty = (row: EditableProductRow): boolean => {
    const key = row.key.trim();
    if (row.isNew) {
      return key.length > 0;
    }
    const orig = savedByKey.get(key);
    if (!orig) return true;
    return (
      row.name.trim() !== (orig.name ?? "").trim() ||
      row.category.trim() !== (orig.category ?? "").trim() ||
      (parseInt(row.price, 10) || 0) !== (orig.price ?? 0)
    );
  };

  const dirtyRows = useMemo(() => rows.filter(isRowDirty), [rows, savedByKey]);

  const visibleRows = useMemo(() => {
    if (categoryFilter === "ALL") return rows;
    return rows.filter(
      (r) => r.isNew || r.category.trim() === categoryFilter
    );
  }, [rows, categoryFilter]);

  const updateRow = (
    rowId: string,
    patch: Partial<EditableProductRow>
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r))
    );
  };

  const addBlankRows = (count: number) => {
    setRows((prev) => [
      ...prev,
      ...Array.from({ length: count }, (_, i) => createBlankRow(i)),
    ]);
  };

  const removeNewRow = (rowId: string) => {
    setRows((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const handleDelete = async (key: string) => {
    const result = await deleteProduct(key);
    if (result?.error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: result.error,
      });
      return;
    }
    setSavedProducts((prev) => prev.filter((p) => p.key !== key));
    setRows((prev) => prev.filter((r) => r.isNew || r.key !== key));
    toast({
      title: "Success",
      description: `Product "${key}" deleted`,
    });
  };

  const handleSaveAll = async () => {
    if (dirtyRows.length === 0) return;

    const allKeys = new Set<string>();
    for (const row of rows) {
      const k = row.key.trim();
      if (!k) continue;
      if (allKeys.has(k)) {
        toast({
          variant: "destructive",
          title: "Duplicate product code",
          description: `Product key "${k}" appears more than once.`,
        });
        return;
      }
      allKeys.add(k);
    }

    setIsSaving(true);
    try {
      const payload = dirtyRows.map((row) => ({
        key: row.key.trim(),
        name: row.name.trim() || `Product_${row.key.trim()}`,
        category: row.category.trim(),
        price: Math.max(0, parseInt(row.price, 10) || 0),
      }));

      const result = await batchUpsertProducts(payload);
      if (result?.error) {
        toast({
          variant: "destructive",
          title: "Save failed",
          description: result.error,
        });
        return;
      }

      toast({
        title: "Success",
        description: `Saved ${payload.length} product(s)`,
      });
      await loadProducts();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Product Management</h1>
          <p className="text-sm text-muted-foreground">
            Define product categories, enter product codes inline, and save in one batch.
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => addBlankRows(1)}>
              <Plus className="h-4 w-4 mr-1" /> Add Row
            </Button>
            <Button variant="outline" onClick={() => addBlankRows(10)}>
              <Plus className="h-4 w-4 mr-1" /> Add 10 Rows
            </Button>
            <Button
              onClick={handleSaveAll}
              disabled={isSaving || dirtyRows.length === 0}
            >
              <Save className="h-4 w-4 mr-1" />
              {isSaving
                ? "Saving..."
                : `Save Changes${dirtyRows.length > 0 ? ` (${dirtyRows.length})` : ""}`}
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={categoryFilter === "ALL" ? "default" : "outline"}
          onClick={() => setCategoryFilter("ALL")}
        >
          All ({savedProducts.length})
        </Button>
        {availableCategories.map((cat) => (
          <Button
            key={cat}
            size="sm"
            variant={categoryFilter === cat ? "default" : "outline"}
            onClick={() => setCategoryFilter(cat)}
          >
            {cat}
          </Button>
        ))}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[180px]">Code (Key)</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="w-[220px]">Category</TableHead>
              <TableHead className="w-[140px]">Price (RSD)</TableHead>
              {isAdmin && <TableHead className="w-[90px]">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 5 : 4} className="text-center py-8">
                  Loading products...
                </TableCell>
              </TableRow>
            ) : visibleRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 5 : 4} className="text-center py-8">
                  No products found. Click "Add Row" or "Add 10 Rows" to start.
                </TableCell>
              </TableRow>
            ) : (
              visibleRows.map((row) => {
                const dirty = isRowDirty(row);
                return (
                  <TableRow
                    key={row.rowId}
                    className={dirty ? "bg-muted/40" : undefined}
                  >
                    <TableCell>
                      {row.isNew && isAdmin ? (
                        <Input
                          value={row.key}
                          placeholder="e.g. KRPA-01"
                          onChange={(e) =>
                            updateRow(row.rowId, { key: e.target.value })
                          }
                        />
                      ) : (
                        <div className="flex items-center gap-2 font-mono text-sm">
                          <span>{row.key}</span>
                          {dirty && <Badge variant="secondary">Edited</Badge>}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {isAdmin ? (
                        <Input
                          value={row.name}
                          placeholder={
                            row.key.trim()
                              ? `Product_${row.key.trim()}`
                              : "Product name"
                          }
                          onChange={(e) =>
                            updateRow(row.rowId, { name: e.target.value })
                          }
                        />
                      ) : (
                        row.name
                      )}
                    </TableCell>
                    <TableCell>
                      {!isAdmin ? (
                        row.category || "—"
                      ) : row.isCustomCategory ? (
                        <div className="flex items-center gap-1">
                          <Input
                            value={row.category}
                            placeholder="Custom category"
                            onChange={(e) =>
                              updateRow(row.rowId, { category: e.target.value })
                            }
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title="Back to preset categories"
                            onClick={() =>
                              updateRow(row.rowId, {
                                isCustomCategory: false,
                                category: PRESET_CATEGORIES[0],
                              })
                            }
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <Select
                          value={row.category || PRESET_CATEGORIES[0]}
                          onValueChange={(val) => {
                            if (val === CUSTOM_CATEGORY_VALUE) {
                              updateRow(row.rowId, {
                                isCustomCategory: true,
                                category: "",
                              });
                            } else {
                              updateRow(row.rowId, { category: val });
                            }
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Category" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableCategories.map((cat) => (
                              <SelectItem key={cat} value={cat}>
                                {cat}
                              </SelectItem>
                            ))}
                            <SelectItem value={CUSTOM_CATEGORY_VALUE}>
                              Custom...
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell>
                      {isAdmin ? (
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          value={row.price}
                          onChange={(e) =>
                            updateRow(row.rowId, { price: e.target.value })
                          }
                        />
                      ) : (
                        `${row.price} RSD`
                      )}
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        {row.isNew ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeNewRow(row.rowId)}
                            title="Remove unsaved row"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(row.key)}
                            title="Delete product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default Products;
