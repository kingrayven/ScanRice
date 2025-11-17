"use client";
import type React from "react";
import { useState, useEffect } from "react";
import { auth, db, storage } from "@/lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
   DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Edit, Trash2, Search, Bug, AlertCircle, X, ImageIcon, Eye } from "lucide-react";

interface Disease {
  id: string;
  name: string;
  description: string;
  symptoms: string;
  severity: "Low" | "Medium" | "High";
  affectedStages: string[];
  imageUrls?: string[];
  imagePaths?: string[];
  diseaseType: "blast" | "blight" | "brown_spot" | "other";
  prevention: string;
  treatment: string;
  createdAt?: any;
}

interface DiseasesSectionProps {
  theme?: "light" | "dark";
}

export function DiseasesSection({ theme }: DiseasesSectionProps) {
  const [user, loading, authError] = useAuthState(auth);
  const [diseases, setDiseases] = useState<Disease[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [editingDisease, setEditingDisease] = useState<Disease | null>(null);
  const [newDisease, setNewDisease] = useState<Partial<Disease>>({
    name: "",
    description: "",
    symptoms: "",
    severity: "Medium",
    affectedStages: [],
    diseaseType: "blast",
    prevention: "",
    treatment: "",
  });

  // For image modal
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedDiseaseImages, setSelectedDiseaseImages] = useState<string[]>([]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setError("You must be logged in to access this data");
      setIsLoading(false);
      return;
    }
    const diseasesRef = collection(db, "diseases");
    const q = query(diseasesRef, orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const diseasesArray = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Disease[];
        setDiseases(diseasesArray);
        setError(null);
        setIsLoading(false);
      },
      (error) => {
        console.error("Firestore error:", error);
        if (error.code === "permission-denied") {
          setError(
            "Database access denied. Please configure Firestore security rules to allow authenticated users to read/write to the 'diseases' collection."
          );
        } else {
          setError(`Database error: ${error.message}`);
        }
        setIsLoading(false);
      }
    );
    return () => unsubscribe();
  }, [user, loading]);

  const filteredDiseases = diseases.filter(
    (disease) =>
      (disease.name?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (disease.description?.toLowerCase() || "").includes(searchTerm.toLowerCase())
  );

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newImages = Array.from(files);
    setSelectedImages((prev) => [...prev, ...newImages]);
    newImages.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreviews((prev) => [...prev, e.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const clearAllImages = () => {
    setSelectedImages([]);
    setImagePreviews([]);
  };

  const openEditDialog = (disease: Disease) => {
    setEditingDisease(disease);
    setNewDisease({
      name: disease.name,
      description: disease.description,
      symptoms: disease.symptoms,
      severity: disease.severity,
      affectedStages: disease.affectedStages,
      diseaseType: disease.diseaseType,
      prevention: disease.prevention,
      treatment: disease.treatment,
    });
    setImagePreviews(disease.imageUrls || []);
    setSelectedImages([]);
    setIsEditDialogOpen(true);
  };

  const closeEditDialog = () => {
    setEditingDisease(null);
    setNewDisease({
      name: "",
      description: "",
      symptoms: "",
      severity: "Medium",
      affectedStages: [],
      diseaseType: "blast",
      prevention: "",
      treatment: "",
    });
    setSelectedImages([]);
    setImagePreviews([]);
    setIsEditDialogOpen(false);
  };

  const handleAddDisease = async () => {
    if (!user) {
      setError("You must be logged in to add diseases");
      return;
    }
    if (!newDisease.name || !newDisease.description || !newDisease.prevention || !newDisease.treatment) {
      setError("Name, description, prevention, and treatment are required");
      return;
    }
    setIsUploading(true);
    const imageUrls: string[] = [];
    const imagePaths: string[] = [];
    try {
      if (selectedImages.length > 0) {
        for (const image of selectedImages) {
          const imagePath = `diseases/${newDisease.diseaseType}/${Date.now()}_${image.name}`;
          const imageRef = ref(storage, imagePath);
          const snapshot = await uploadBytes(imageRef, image);
          const imageUrl = await getDownloadURL(snapshot.ref);
          imageUrls.push(imageUrl);
          imagePaths.push(imagePath);
        }
      }
      const disease = {
        name: newDisease.name,
        description: newDisease.description,
        symptoms: newDisease.symptoms || "",
        severity: newDisease.severity as "Low" | "Medium" | "High",
        affectedStages: newDisease.affectedStages || [],
        diseaseType: newDisease.diseaseType || "blast",
        prevention: newDisease.prevention,
        treatment: newDisease.treatment,
        imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
        imagePaths: imagePaths.length > 0 ? imagePaths : undefined,
        createdAt: serverTimestamp(),
      };
      const diseasesRef = collection(db, "diseases");
      await addDoc(diseasesRef, disease);
      setNewDisease({
        name: "",
        description: "",
        symptoms: "",
        severity: "Medium",
        affectedStages: [],
        diseaseType: "blast",
        prevention: "",
        treatment: "",
      });
      setSelectedImages([]);
      setImagePreviews([]);
      setIsAddDialogOpen(false);
      setError(null);
    } catch (error: any) {
      console.error("Error adding disease:", error);
      if (error.code === "permission-denied") {
        setError("Permission denied. Please check Firestore security rules.");
      } else {
        setError(`Failed to add disease: ${error.message}`);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateDisease = async () => {
    if (!user || !editingDisease) {
      setError("You must be logged in to update diseases");
      return;
    }
    if (!newDisease.name || !newDisease.description || !newDisease.prevention || !newDisease.treatment) {
      setError("Name, description, prevention, and treatment are required");
      return;
    }
    setIsUploading(true);
    const newImageUrls: string[] = [];
    const newImagePaths: string[] = [];
    try {
      if (selectedImages.length > 0) {
        for (const image of selectedImages) {
          const imagePath = `diseases/${newDisease.diseaseType}/${Date.now()}_${image.name}`;
          const imageRef = ref(storage, imagePath);
          const snapshot = await uploadBytes(imageRef, image);
          const imageUrl = await getDownloadURL(snapshot.ref);
          newImageUrls.push(imageUrl);
          newImagePaths.push(imagePath);
        }
      }
      const existingImageUrls = editingDisease.imageUrls || [];
      const existingImagePaths = editingDisease.imagePaths || [];
      const updatedImageUrls = [...existingImageUrls, ...newImageUrls];
      const updatedImagePaths = [...existingImagePaths, ...newImagePaths];
      const diseaseUpdate = {
        name: newDisease.name,
        description: newDisease.description,
        symptoms: newDisease.symptoms || "",
        severity: newDisease.severity as "Low" | "Medium" | "High",
        affectedStages: newDisease.affectedStages || [],
        diseaseType: newDisease.diseaseType || "blast",
        prevention: newDisease.prevention,
        treatment: newDisease.treatment,
        imageUrls: updatedImageUrls.length > 0 ? updatedImageUrls : undefined,
        imagePaths: updatedImagePaths.length > 0 ? updatedImagePaths : undefined,
        updatedAt: serverTimestamp(),
      };
      const diseaseRef = doc(db, "diseases", editingDisease.id);
      await updateDoc(diseaseRef, diseaseUpdate);
      closeEditDialog();
      setError(null);
    } catch (error: any) {
      console.error("Error updating disease:", error);
      if (error.code === "permission-denied") {
        setError("Permission denied. Please check Firestore security rules.");
      } else {
        setError(`Failed to update disease: ${error.message}`);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDisease = async (id: string) => {
    if (!user) {
      setError("You must be logged in to delete diseases");
      return;
    }
    if (!confirm("Are you sure you want to delete this disease?")) return;
    try {
      const disease = diseases.find((d) => d.id === id);
      if (disease?.imagePaths && disease.imagePaths.length > 0) {
        for (const imagePath of disease.imagePaths) {
          try {
            const imageRef = ref(storage, imagePath);
            await deleteObject(imageRef);
          } catch (imageError) {
            console.warn("Could not delete image:", imageError);
          }
        }
      }
      const diseaseRef = doc(db, "diseases", id);
      await deleteDoc(diseaseRef);
      setError(null);
    } catch (error: any) {
      console.error("Error deleting disease:", error);
      if (error.code === "permission-denied") {
        setError("Permission denied. Please check Firestore security rules.");
      } else {
        setError(`Failed to delete disease: ${error.message}`);
      }
    }
  };

  const removeExistingImage = async (imageUrl: string, imagePath: string) => {
    if (!editingDisease) return;
    try {
      const imageRef = ref(storage, imagePath);
      await deleteObject(imageRef);
      const updatedImageUrls = editingDisease.imageUrls?.filter(url => url !== imageUrl) || [];
      const updatedImagePaths = editingDisease.imagePaths?.filter(path => path !== imagePath) || [];
      setEditingDisease({
        ...editingDisease,
        imageUrls: updatedImageUrls,
        imagePaths: updatedImagePaths
      });
      setImagePreviews(updatedImageUrls);
    } catch (error) {
      console.error("Error deleting image:", error);
      setError("Failed to delete image");
    }
  };

  const openImageModal = (imageUrls: string[]) => {
    setSelectedDiseaseImages(imageUrls);
    setIsImageModalOpen(true);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "High":
        return "bg-red-100 text-red-800";
      case "Medium":
        return "bg-yellow-100 text-yellow-800";
      case "Low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getDiseaseTypeColor = (diseaseType: string) => {
    switch (diseaseType) {
      case "blast":
        return "bg-blue-100 text-blue-800";
      case "blight":
        return "bg-purple-100 text-purple-800";
      case "brown_spot":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading || isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading diseases...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Disease Management</h2>
          <p className="text-muted-foreground">Manage rice diseases and their information</p>
        </div>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Disease Management</h2>
          <p className="text-muted-foreground">Manage rice diseases and their information</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Add Disease
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Disease</DialogTitle>
              <div className="sr-only">Add a new rice disease to the database</div>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Disease Name *</Label>
                  <Input
                    id="name"
                    value={newDisease.name}
                    onChange={(e) => setNewDisease({ ...newDisease, name: e.target.value })}
                    placeholder="Enter disease name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="diseaseType">Disease Type *</Label>
                  <Select
                    value={newDisease.diseaseType}
                    onValueChange={(value) =>
                      setNewDisease({
                        ...newDisease,
                        diseaseType: value as "blast" | "blight" | "brown_spot" | "other",
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="blast">Blast</SelectItem>
                      <SelectItem value="blight">Blight</SelectItem>
                      <SelectItem value="brown_spot">Brown Spot</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="severity">Severity Level</Label>
                  <Select
                    value={newDisease.severity}
                    onValueChange={(value) =>
                      setNewDisease({ ...newDisease, severity: value as "Low" | "Medium" | "High" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="affectedStages">Affected Growth Stages</Label>
                  <Input
                    id="affectedStages"
                    value={newDisease.affectedStages?.join(", ") || ""}
                    onChange={(e) =>
                      setNewDisease({
                        ...newDisease,
                        affectedStages: e.target.value.split(",").map((s) => s.trim()),
                      })
                    }
                    placeholder="Seedling, Tillering, Flowering"
                  />
                </div>
              </div>
              {/* Image Upload Section */}
              <div className="space-y-2">
                <Label htmlFor="image">Disease Images (Multiple allowed)</Label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1">
                    <Input
                      id="image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="cursor-pointer"
                      multiple
                    />
                  </div>
                  {imagePreviews.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearAllImages}
                className={`gap-2 whitespace-nowrap text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
              >
                <X className="h-4 w-4" />
                Clear All
              </Button>
                  )}
                </div>
                {imagePreviews.length > 0 && (
                  <div className="mt-3">
                    {imagePreviews.length > 5 ? (
                      <Badge variant="secondary" className="px-3 py-1.5 text-sm">
                        {imagePreviews.length} images selected
                      </Badge>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {imagePreviews.map((preview, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={preview}
                              alt={`Preview ${index + 1}`}
                              className="w-full h-20 sm:h-24 object-cover rounded-md border border-gray-200"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => removeImage(index)}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={newDisease.description}
                  onChange={(e) => setNewDisease({ ...newDisease, description: e.target.value })}
                  placeholder="Enter disease description"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="symptoms">Symptoms</Label>
                <Textarea
                  id="symptoms"
                  value={newDisease.symptoms}
                  onChange={(e) => setNewDisease({ ...newDisease, symptoms: e.target.value })}
                  placeholder="Enter disease symptoms"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prevention">Prevention Methods *</Label>
                <Textarea
                  id="prevention"
                  value={newDisease.prevention}
                  onChange={(e) => setNewDisease({ ...newDisease, prevention: e.target.value })}
                  placeholder="Enter prevention methods"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatment">Treatment Methods *</Label>
                <Textarea
                  id="treatment"
                  value={newDisease.treatment}
                  onChange={(e) => setNewDisease({ ...newDisease, treatment: e.target.value })}
                  placeholder="Enter treatment methods"
                  rows={3}
                />
              </div>
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                <Button 
                  variant="outline" 
                  onClick={() => setIsAddDialogOpen(false)}
                  className={`text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddDisease}
                  disabled={isUploading}
                  className="w-full sm:w-auto"
                >
                  {isUploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    "Add Disease"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Disease Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Disease</DialogTitle>
            <div className="sr-only">Update the rice disease information</div>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Disease Name *</Label>
                <Input
                  id="edit-name"
                  value={newDisease.name}
                  onChange={(e) => setNewDisease({ ...newDisease, name: e.target.value })}
                  placeholder="Enter disease name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-diseaseType">Disease Type *</Label>
                <Select
                  value={newDisease.diseaseType}
                  onValueChange={(value) =>
                    setNewDisease({
                      ...newDisease,
                      diseaseType: value as "blast" | "blight" | "brown_spot" | "other",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="blast">Blast</SelectItem>
                    <SelectItem value="blight">Blight</SelectItem>
                    <SelectItem value="brown_spot">Brown Spot</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-severity">Severity Level</Label>
                <Select
                  value={newDisease.severity}
                  onValueChange={(value) =>
                    setNewDisease({ ...newDisease, severity: value as "Low" | "Medium" | "High" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-affectedStages">Affected Growth Stages</Label>
                <Input
                  id="edit-affectedStages"
                  value={newDisease.affectedStages?.join(", ") || ""}
                  onChange={(e) =>
                    setNewDisease({
                      ...newDisease,
                      affectedStages: e.target.value.split(",").map((s) => s.trim()),
                    })
                  }
                  placeholder="Seedling, Tillering, Flowering"
                />
              </div>
            </div>
            {/* Image Upload Section for Edit */}
            <div className="space-y-2">
              <Label htmlFor="edit-image">Add More Images (Multiple allowed)</Label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <Input
                    id="edit-image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="cursor-pointer"
                    multiple
                  />
                </div>
                {(imagePreviews.length > 0 || selectedImages.length > 0) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearAllImages}
                    className={`gap-2 whitespace-nowrap text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
                  >
                    <X className="h-4 w-4" />
                    Clear All
                  </Button>
                )}
              </div>
              {editingDisease?.imageUrls && editingDisease.imageUrls.length > 0 && (
                <div className="mt-3">
                  <Label className="text-sm font-medium">Existing Images</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-2">
                    {editingDisease.imageUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={url}
                          alt={`Existing image ${index + 1}`}
                          className="w-full h-20 sm:h-24 object-cover rounded-md border border-gray-200"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeExistingImage(url, editingDisease.imagePaths![index])}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {selectedImages.length > 0 && (
                <div className="mt-3">
                  <Label className="text-sm font-medium">New Images to Add</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-2">
                    {imagePreviews
                      .filter((preview, index) => index >= (editingDisease?.imageUrls?.length || 0))
                      .map((preview, index) => (
                        <div key={index} className="relative group">
                          <img
                            src={preview}
                            alt={`New image ${index + 1}`}
                            className="w-full h-20 sm:h-24 object-cover rounded-md border border-gray-200"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => removeImage(index + (editingDisease?.imageUrls?.length || 0))}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description *</Label>
              <Textarea
                id="edit-description"
                value={newDisease.description}
                onChange={(e) => setNewDisease({ ...newDisease, description: e.target.value })}
                placeholder="Enter disease description"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-symptoms">Symptoms</Label>
              <Textarea
                id="edit-symptoms"
                value={newDisease.symptoms}
                onChange={(e) => setNewDisease({ ...newDisease, symptoms: e.target.value })}
                placeholder="Enter disease symptoms"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-prevention">Prevention Methods *</Label>
              <Textarea
                id="edit-prevention"
                value={newDisease.prevention}
                onChange={(e) => setNewDisease({ ...newDisease, prevention: e.target.value })}
                placeholder="Enter prevention methods"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-treatment">Treatment Methods *</Label>
              <Textarea
                id="edit-treatment"
                value={newDisease.treatment}
                onChange={(e) => setNewDisease({ ...newDisease, treatment: e.target.value })}
                placeholder="Enter treatment methods"
                rows={3}
              />
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
        <Button
          variant="outline"
          onClick={closeEditDialog}
          className={theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}
        >
          Cancel
        </Button>
              <Button
                onClick={handleUpdateDisease}
                disabled={isUploading}
                className="w-full sm:w-auto"
              >
                {isUploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating...
                  </>
                ) : (
                  "Update Disease"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Search Bar */}
      <div className="relative max-w-md w-full">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search diseases..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 w-full"
        />
      </div>

      {/* Diseases Grid */}
      {diseases.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {filteredDiseases.map((disease) => (
            <Card
              key={disease.id}
              className="hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-800"
            >
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold leading-tight">{disease.name}</CardTitle>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <Badge className={getSeverityColor(disease.severity)}>
                        {disease.severity} Severity
                      </Badge>
                      <Badge className={getDiseaseTypeColor(disease.diseaseType)}>
                        {disease.diseaseType.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => openEditDialog(disease)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteDisease(disease.id)}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-4 text-sm">
                  {disease.imageUrls && disease.imageUrls.length > 0 && (
                    <div className="flex items-center justify-between p-2 bg-muted/40 rounded-md">
                      <span className="font-medium">
                        {disease.imageUrls.length} image{disease.imageUrls.length !== 1 ? "s" : ""}
                      </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openImageModal(disease.imageUrls!)}
                    className={`gap-1.5 ${
                      theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Show Images
                  </Button>
                    </div>
                  )}
                  <div>
                    <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide mb-1">
                      Description
                    </h4>
                    <p className="leading-relaxed">{disease.description}</p>
                  </div>
                  {disease.symptoms && (
                    <div>
                      <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide mb-1">
                        Symptoms
                      </h4>
                      <p className="leading-relaxed">{disease.symptoms}</p>
                    </div>
                  )}
                  {disease.affectedStages && disease.affectedStages.length > 0 && (
                    <div>
                      <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide mb-1">
                        Affected Stages
                      </h4>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {disease.affectedStages.map((stage, index) => (
                          <Badge key={index} variant="outline" className="text-xs px-2 py-0.5">
                            {stage}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide mb-1">
                      Prevention
                    </h4>
                    <p className="leading-relaxed">{disease.prevention}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide mb-1">
                      Treatment
                    </h4>
                    <p className="leading-relaxed">{disease.treatment}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-4">
          <Bug className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No diseases added yet</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Start by adding your first rice disease to the database
          </p>
          <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add First Disease
          </Button>
        </div>
      )}

      {diseases.length > 0 && filteredDiseases.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No diseases found matching your search.</p>
        </div>
      )}

{/* ✅ Image Modal - Scrollbar Hidden */}
<Dialog open={isImageModalOpen} onOpenChange={setIsImageModalOpen}>
  <DialogContent className="max-w-6xl p-4">
    <DialogHeader className="sr-only">
      <DialogTitle>Disease Images</DialogTitle>
      <DialogDescription>
        {selectedDiseaseImages.length === 1 
          ? "Viewing disease image" 
          : `Viewing ${selectedDiseaseImages.length} disease images`
        }
      </DialogDescription>
    </DialogHeader>
    
    <div 
      className="max-h-[80vh] overflow-y-auto"
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
    >
      <style jsx>{`
        div[style*="scrollbarWidth"]::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      
      <div className="py-2">
        {selectedDiseaseImages.length >= 1 && selectedDiseaseImages.length <= 3 ? (
          <div className="grid grid-cols-1 gap-4">
            {selectedDiseaseImages.map((url, index) => (
              <div
                key={index}
                className="rounded-md overflow-hidden border bg-card shadow-sm"
              >
                <img
                  src={url}
                  alt={`Disease image ${index + 1} of ${selectedDiseaseImages.length}`}
                  className="w-full h-auto max-h-[70vh] object-contain"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {selectedDiseaseImages.map((url, index) => (
              <div
                key={index}
                className="aspect-square rounded-md overflow-hidden border bg-card shadow-sm hover:shadow-md transition-shadow"
              >
                <img
                  src={url}
                  alt={`Disease image ${index + 1} of ${selectedDiseaseImages.length}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
    
    <div className="flex justify-end mt-4">
      <DialogClose asChild>
        <Button 
          variant="outline"
          className={theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}
        >
          Close
        </Button>
      </DialogClose>
    </div>
  </DialogContent>
</Dialog>
    </div>
  );
}