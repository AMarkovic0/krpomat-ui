
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings, Trash2 } from "lucide-react";
import {
  deleteMachine,
  editMachine,
  getMachineSlots,
  getUsers,
  updateMachineConfig,
  updateMachineSlots,
} from "../api";
import { getProducts, type Product } from "../api/products";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

export interface MachineSettingsUpdates {
  name?: string;
  phone?: string;
  companyName?: string;
  slots?: number;
}

interface VendingMachineSettingsProps {
  id: string;
  initialName: string;
  initialPhone?: string;
  initialSlots: number;
  initialCompanyName: string;
  onSave?: (updates: MachineSettingsUpdates) => void;
}

export function VendingMachineSettings({
  id,
  initialName,
  initialPhone = "",
  initialSlots,
  initialCompanyName,
  onSave,
}: VendingMachineSettingsProps) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [slots, setSlots] = useState(initialSlots.toString());
  const [companyName, setCompanyName] = useState(initialCompanyName);
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<string[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<Record<number, string>>({});
  const [initialSelectedProducts, setInitialSelectedProducts] = useState<Record<number, string>>({});
  const navigate = useNavigate();
  const isAdmin = localStorage.getItem("username") === "admin";

  useEffect(() => {
    if (!open) return;

    setName(initialName);
    setPhone(initialPhone);
    setSlots(initialSlots.toString());
    setCompanyName(initialCompanyName);

    const fetchData = async () => {
      try {
        const [productsData, slotsData, usersData] = await Promise.all([
          getProducts(),
          getMachineSlots(id),
          isAdmin ? getUsers() : Promise.resolve([]),
        ]);
        setProducts(productsData);
        if (isAdmin && Array.isArray(usersData)) {
          const uniqueUsers = Array.from(
            new Set(
              initialCompanyName && !usersData.includes(initialCompanyName)
                ? [initialCompanyName, ...usersData]
                : usersData
            )
          );
          setUsers(uniqueUsers);
        }

        if (slotsData && !slotsData.error && Array.isArray(slotsData)) {
          const assignments: Record<number, string> = {};
          slotsData.forEach((slot: { slot: number; product_key: string | null }) => {
            const slotIndex = slot.slot - 1;
            if (slot.product_key) {
              const product = productsData.find((p) => p.key === slot.product_key);
              if (product) {
                assignments[slotIndex] = String(product.id);
              }
            } else {
              assignments[slotIndex] = "none";
            }
          });
          setSelectedProducts(assignments);
          setInitialSelectedProducts(assignments);
        } else {
          setSelectedProducts({});
          setInitialSelectedProducts({});
        }
      } catch (error) {
        console.error("Error fetching products or slots:", error);
      }
    };

    fetchData();
  }, [open, id, initialName, initialPhone, initialSlots, initialCompanyName]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow numbers and basic phone number characters
    const value = e.target.value.replace(/[^\d+\-() ]/g, '');
    setPhone(value);
  };

  const handleSlotsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value >= 1 && value <= 5) {
      setSlots(e.target.value);
    }
  };

  const handleSave = async () => {
    const parsedSlots = parseInt(slots, 10);
    if (!name.trim()) {
      toast({
        variant: "destructive",
        title: "Validation error",
        description: "Machine name cannot be empty",
      });
      return;
    }
    if (isNaN(parsedSlots) || parsedSlots < 1 || parsedSlots > 5) {
      toast({
        variant: "destructive",
        title: "Validation error",
        description: "Slots must be between 1 and 5",
      });
      return;
    }

    const nameChanged = name !== initialName;
    const phoneChanged = phone !== initialPhone;
    const companyChanged = companyName !== initialCompanyName;
    const slotsCountChanged = parsedSlots !== initialSlots;

    const slotProductsChanged = Array.from({ length: parsedSlots }, (_, index) => {
      const currentVal = selectedProducts[index] || "none";
      const initialVal = initialSelectedProducts[index] || "none";
      return currentVal !== initialVal;
    }).some(Boolean);

    if (
      !nameChanged &&
      !phoneChanged &&
      !companyChanged &&
      !slotsCountChanged &&
      !slotProductsChanged
    ) {
      setOpen(false);
      return;
    }

    setIsSaving(true);
    const errors: string[] = [];
    const appliedUpdates: MachineSettingsUpdates = {};

    try {
      if (nameChanged || phoneChanged) {
        const result = await editMachine(id, name, parsedSlots, phone);
        if (result?.error) {
          errors.push(`Name/Phone: ${result.error}`);
        } else {
          if (nameChanged) appliedUpdates.name = name;
          if (phoneChanged) appliedUpdates.phone = phone;
        }
      }

      if (companyChanged || slotsCountChanged) {
        const result = await updateMachineConfig(id, {
          ...(companyChanged ? { username: companyName } : {}),
          ...(slotsCountChanged ? { num_of_prod: parsedSlots } : {}),
        });
        if (result?.error) {
          errors.push(`Config: ${result.error}`);
        } else {
          if (companyChanged) appliedUpdates.companyName = companyName;
          if (slotsCountChanged) appliedUpdates.slots = parsedSlots;
        }
      }

      if (slotProductsChanged) {
        const slotsWithKeys: Record<number, string> = {};
        for (let index = 0; index < parsedSlots; index++) {
          const productId = selectedProducts[index];
          if (productId && productId !== "none") {
            const product = products.find((p) => String(p.id) === productId);
            slotsWithKeys[index] = product ? product.key : "none";
          } else {
            slotsWithKeys[index] = "none";
          }
        }
        const result = await updateMachineSlots(id, slotsWithKeys);
        if (result?.error) {
          errors.push(`Slot products: ${result.error}`);
        }
      }

      if (Object.keys(appliedUpdates).length > 0) {
        onSave?.(appliedUpdates);
      }

      if (errors.length > 0) {
        toast({
          variant: "destructive",
          title: "Partial or failed update",
          description: errors.join("; "),
        });
      } else {
        toast({
          title: "Success",
          description: "Machine settings updated successfully",
        });
        setOpen(false);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this machine?")) {
      setIsDeleting(true);
      try {
        await deleteMachine(id);
        setOpen(false);
        toast({
          title: "Success",
          description: "Machine deleted successfully",
        });
        // Use React Router to navigate to the same page (refresh)
        navigate(0);
      } catch (error) {
        console.error("Error deleting machine:", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to delete machine",
        });
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 h-8 w-8"
          onClick={(e) => e.stopPropagation()}
        >
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-[425px]"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle>Machine Settings</DialogTitle>
          <DialogDescription>
            Configure the vending machine settings. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <label htmlFor="name" className="text-right">
              Name
            </label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <label htmlFor="companyName" className="text-right">
              Company
            </label>
            {isAdmin ? (
              <Select value={companyName} onValueChange={setCompanyName}>
                <SelectTrigger id="companyName" className="col-span-3">
                  <SelectValue placeholder="Select company" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user} value={user}>
                      {user}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                id="companyName"
                value={companyName}
                disabled
                className="col-span-3"
              />
            )}
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <label htmlFor="phone" className="text-right">
              Phone
            </label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={handlePhoneChange}
              placeholder="+1 (234) 567-8900"
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <label htmlFor="slots" className="text-right">
              Slots (1-5)
            </label>
            <Input
              id="slots"
              value={slots}
              onChange={handleSlotsChange}
              className="col-span-3"
              type="number"
              min="1"
              max="5"
            />
          </div>
          
          {/* Product Selection for Each Slot */}
          {Array.from({ length: parseInt(slots) || 1 }, (_, index) => (
            <div key={index} className="grid grid-cols-4 items-center gap-4">
              <label className="text-right">
                Slot {index + 1}
              </label>
              <Select
                value={selectedProducts[index] || "none"}
                onValueChange={(value) => 
                  setSelectedProducts(prev => ({ ...prev, [index]: value }))
                }
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select product" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No product</SelectItem>
                  {products.map((product) => (
                    <SelectItem key={String(product.id)} value={String(product.id)}>
                      {product.name} - ${product.price}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        <div className="flex justify-end space-x-2">
          <Button 
            variant="destructive" 
            onClick={handleDelete}
            disabled={isDeleting || isSaving}
            className="flex items-center"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
          <Button onClick={handleSave} disabled={isSaving || isDeleting}>
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
