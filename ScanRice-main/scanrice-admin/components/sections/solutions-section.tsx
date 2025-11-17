"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit, Trash2, Search, Lightbulb, ImageIcon, X, Eye } from "lucide-react";
import { db, storage } from "@/lib/firebase";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';


interface SolutionsSectionProps {
  theme?: "light" | "dark";
}

interface Solution {
  id: string;
  title: string;
  description: string;
  treatment: string;
  type: "Chemical" | "Biological" | "Cultural" | "Integrated";
  targetDiseases: string[];
  effectiveness: "Low" | "Medium" | "High";
  imageUrls?: string[];
  imagePaths?: string[];
  createdAt?: any;
  // ❌ Remove theme from here — it doesn't belong in Solution data
}

export function SolutionsSection({ theme }: SolutionsSectionProps) {
  const [solutions, setSolutions] = useState<Solution[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [editingSolution, setEditingSolution] = useState<Solution | null>(null);
  const [newSolution, setNewSolution] = useState<Partial<Solution>>({
    title: "",
    description: "",
    treatment: "",
    type: "Chemical",
    targetDiseases: [],
    effectiveness: "Medium",
  });

  // For image modal
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedSolutionImages, setSelectedSolutionImages] = useState<string[]>([]);

  useEffect(() => {
    const q = query(collection(db, "solutions"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const solutionsData: Solution[] = [];
      querySnapshot.forEach((doc) => {
        solutionsData.push({ id: doc.id, ...doc.data() } as Solution);
      });
      setSolutions(solutionsData);
    });

    return () => unsubscribe();
  }, []);

  const filteredSolutions = solutions.filter(
    (solution) =>
      (solution.title?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (solution.description?.toLowerCase() || "").includes(searchTerm.toLowerCase()),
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

  const openEditDialog = (solution: Solution) => {
    setEditingSolution(solution);
    setNewSolution({
      title: solution.title,
      description: solution.description,
      treatment: solution.treatment,
      type: solution.type,
      targetDiseases: solution.targetDiseases,
      effectiveness: solution.effectiveness,
    });
    setImagePreviews(solution.imageUrls || []);
    setSelectedImages([]);
    setIsEditDialogOpen(true);
  };

  const closeEditDialog = () => {
    setEditingSolution(null);
    setNewSolution({
      title: "",
      description: "",
      treatment: "",
      type: "Chemical",
      targetDiseases: [],
      effectiveness: "Medium",
    });
    setSelectedImages([]);
    setImagePreviews([]);
    setIsEditDialogOpen(false);
  };

  const handleAddSolution = async () => {
    if (!newSolution.title || !newSolution.description || !newSolution.treatment) {
      alert("Title, description, and treatment instructions are required.");
      return;
    }

    setIsUploading(true);
    const imageUrls: string[] = [];
    const imagePaths: string[] = [];

    try {
      if (selectedImages.length > 0) {
        for (const image of selectedImages) {
          const imagePath = `solutions/${Date.now()}_${image.name}`;
          const imageRef = ref(storage, imagePath);
          const snapshot = await uploadBytes(imageRef, image);
          const imageUrl = await getDownloadURL(snapshot.ref);

          imageUrls.push(imageUrl);
          imagePaths.push(imagePath);
        }
      }

      await addDoc(collection(db, "solutions"), {
        title: newSolution.title,
        description: newSolution.description,
        treatment: newSolution.treatment,
        type: newSolution.type,
        targetDiseases: newSolution.targetDiseases || [],
        effectiveness: newSolution.effectiveness,
        imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
        imagePaths: imagePaths.length > 0 ? imagePaths : undefined,
        createdAt: serverTimestamp(),
      });

      setNewSolution({
        title: "",
        description: "",
        treatment: "",
        type: "Chemical",
        targetDiseases: [],
        effectiveness: "Medium",
      });
      setSelectedImages([]);
      setImagePreviews([]);
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error("Error adding solution:", error);
      alert("Failed to add solution. Please check your connection and try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleUpdateSolution = async () => {
    if (!editingSolution) return;

    if (!newSolution.title || !newSolution.description || !newSolution.treatment) {
      alert("Title, description, and treatment instructions are required.");
      return;
    }

    setIsUploading(true);
    const newImageUrls: string[] = [];
    const newImagePaths: string[] = [];

    try {
      if (selectedImages.length > 0) {
        for (const image of selectedImages) {
          const imagePath = `solutions/${Date.now()}_${image.name}`;
          const imageRef = ref(storage, imagePath);
          const snapshot = await uploadBytes(imageRef, image);
          const imageUrl = await getDownloadURL(snapshot.ref);

          newImageUrls.push(imageUrl);
          newImagePaths.push(imagePath);
        }
      }

      const existingImageUrls = editingSolution.imageUrls || [];
      const existingImagePaths = editingSolution.imagePaths || [];
      
      const updatedImageUrls = [...existingImageUrls, ...newImageUrls];
      const updatedImagePaths = [...existingImagePaths, ...newImagePaths];

      const solutionUpdate = {
        title: newSolution.title,
        description: newSolution.description,
        treatment: newSolution.treatment,
        type: newSolution.type,
        targetDiseases: newSolution.targetDiseases || [],
        effectiveness: newSolution.effectiveness,
        imageUrls: updatedImageUrls.length > 0 ? updatedImageUrls : undefined,
        imagePaths: updatedImagePaths.length > 0 ? updatedImagePaths : undefined,
        updatedAt: serverTimestamp(),
      };

      const solutionRef = doc(db, "solutions", editingSolution.id);
      await updateDoc(solutionRef, solutionUpdate);

      closeEditDialog();
    } catch (error) {
      console.error("Error updating solution:", error);
      alert("Failed to update solution. Please check your connection and try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteSolution = async (id: string) => {
    if (!confirm("Are you sure you want to delete this solution?")) return;

    try {
      const solution = solutions.find((s) => s.id === id);

      if (solution?.imagePaths && solution.imagePaths.length > 0) {
        for (const imagePath of solution.imagePaths) {
          try {
            const imageRef = ref(storage, imagePath);
            await deleteObject(imageRef);
          } catch (imageError) {
            console.warn("Could not delete solution image:", imageError);
          }
        }
      }

      await deleteDoc(doc(db, "solutions", id));
    } catch (error) {
      console.error("Error deleting solution:", error);
      alert("Failed to delete solution. Please try again.");
    }
  };

  const removeExistingImage = async (imageUrl: string, imagePath: string) => {
    if (!editingSolution) return;

    try {
      const imageRef = ref(storage, imagePath);
      await deleteObject(imageRef);

      const updatedImageUrls = editingSolution.imageUrls?.filter(url => url !== imageUrl) || [];
      const updatedImagePaths = editingSolution.imagePaths?.filter(path => path !== imagePath) || [];

      setEditingSolution({
        ...editingSolution,
        imageUrls: updatedImageUrls,
        imagePaths: updatedImagePaths
      });

      setImagePreviews(updatedImageUrls);
    } catch (error) {
      console.error("Error deleting image:", error);
      alert("Failed to delete image");
    }
  };

  const openImageModal = (imageUrls: string[]) => {
    setSelectedSolutionImages(imageUrls);
    setIsImageModalOpen(true);
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "Chemical":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200";
      case "Biological":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200";
      case "Cultural":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200";
      case "Integrated":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-200";
    }
  };

  const getEffectivenessColor = (effectiveness: string) => {
    switch (effectiveness) {
      case "High":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200";
      case "Medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200";
      case "Low":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-200";
    }
  };

  const getImageGridClass = (imageCount: number) => {
    if (imageCount === 1) {
      return "grid-cols-1 max-w-2xl";
    } else if (imageCount === 2) {
      return "grid-cols-1 md:grid-cols-2 max-w-4xl";
    } else if (imageCount === 3) {
      return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 max-w-6xl";
    } else {
      return "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 max-w-4xl";
    }
  };

  const getImageSizeClass = (imageCount: number) => {
    if (imageCount <= 3) {
      return "aspect-square";
    } else {
      return "aspect-square";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Solution Management</h2>
          <p className="text-muted-foreground">Manage treatment solutions for rice diseases</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Add Solution
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Solution</DialogTitle>
              <DialogDescription>Add a new treatment solution to the database</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Solution Title *</Label>
                <Input
                  id="title"
                  value={newSolution.title}
                  onChange={(e) => setNewSolution({ ...newSolution, title: e.target.value })}
                  placeholder="Enter solution title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="image">Solution Images (Multiple allowed)</Label>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Treatment Type</Label>
                  <Select
                    value={newSolution.type}
                    onValueChange={(value) =>
                      setNewSolution({
                        ...newSolution,
                        type: value as "Chemical" | "Biological" | "Cultural" | "Integrated",
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Chemical">Chemical</SelectItem>
                      <SelectItem value="Biological">Biological</SelectItem>
                      <SelectItem value="Cultural">Cultural</SelectItem>
                      <SelectItem value="Integrated">Integrated</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="effectiveness">Effectiveness</Label>
                  <Select
                    value={newSolution.effectiveness}
                    onValueChange={(value) =>
                      setNewSolution({ ...newSolution, effectiveness: value as "Low" | "Medium" | "High" })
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={newSolution.description}
                  onChange={(e) => setNewSolution({ ...newSolution, description: e.target.value })}
                  placeholder="Enter solution description"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="treatment">Treatment Instructions *</Label>
                <Textarea
                  id="treatment"
                  value={newSolution.treatment}
                  onChange={(e) => setNewSolution({ ...newSolution, treatment: e.target.value })}
                  placeholder="Enter detailed treatment instructions"
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="targetDiseases">Target Diseases</Label>
                <Input
                  id="targetDiseases"
                  value={newSolution.targetDiseases?.join(", ") || ""}
                  onChange={(e) =>
                    setNewSolution({
                      ...newSolution,
                      targetDiseases: e.target.value.split(",").map((s) => s.trim()),
                    })
                  }
                  placeholder="Blast, Blight, Brown Spot (comma separated)"
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                <Button 
                  variant="outline" 
                  onClick={() => setIsAddDialogOpen(false)}
                  className={`text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddSolution}
                  disabled={isUploading}
                  className="w-full sm:w-auto"
                >
                  {isUploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    "Add Solution"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Solution Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Solution</DialogTitle>
            <DialogDescription>Update the treatment solution information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Solution Title *</Label>
              <Input
                id="edit-title"
                value={newSolution.title}
                onChange={(e) => setNewSolution({ ...newSolution, title: e.target.value })}
                placeholder="Enter solution title"
              />
            </div>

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
                    Clear New Images
                  </Button>
                )}
              </div>

              {editingSolution?.imageUrls && editingSolution.imageUrls.length > 0 && (
                <div className="mt-3">
                  <Label className="text-sm font-medium">Existing Images</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-2">
                    {editingSolution.imageUrls.map((url, index) => (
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
                          onClick={() => removeExistingImage(url, editingSolution.imagePaths![index])}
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
                      .filter((preview, index) => index >= (editingSolution?.imageUrls?.length || 0))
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
                            onClick={() => removeImage(index + (editingSolution?.imageUrls?.length || 0))}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-type">Treatment Type</Label>
                <Select
                  value={newSolution.type}
                  onValueChange={(value) =>
                    setNewSolution({
                      ...newSolution,
                      type: value as "Chemical" | "Biological" | "Cultural" | "Integrated",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Chemical">Chemical</SelectItem>
                    <SelectItem value="Biological">Biological</SelectItem>
                    <SelectItem value="Cultural">Cultural</SelectItem>
                    <SelectItem value="Integrated">Integrated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-effectiveness">Effectiveness</Label>
                <Select
                  value={newSolution.effectiveness}
                  onValueChange={(value) =>
                    setNewSolution({ ...newSolution, effectiveness: value as "Low" | "Medium" | "High" })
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description *</Label>
              <Textarea
                id="edit-description"
                value={newSolution.description}
                onChange={(e) => setNewSolution({ ...newSolution, description: e.target.value })}
                placeholder="Enter solution description"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-treatment">Treatment Instructions *</Label>
              <Textarea
                id="edit-treatment"
                value={newSolution.treatment}
                onChange={(e) => setNewSolution({ ...newSolution, treatment: e.target.value })}
                placeholder="Enter detailed treatment instructions"
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-targetDiseases">Target Diseases</Label>
              <Input
                id="edit-targetDiseases"
                value={newSolution.targetDiseases?.join(", ") || ""}
                onChange={(e) =>
                  setNewSolution({
                    ...newSolution,
                    targetDiseases: e.target.value.split(",").map((s) => s.trim()),
                  })
                }
                placeholder="Blast, Blight, Brown Spot (comma separated)"
              />
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
          <Button 
            variant="outline" 
            onClick={closeEditDialog}
            className={`text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
          >
            Cancel
          </Button>
              <Button
                onClick={handleUpdateSolution}
                disabled={isUploading}
                className="w-full sm:w-auto"
              >
                {isUploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating...
                  </>
                ) : (
                  "Update Solution"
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
          placeholder="Search solutions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 w-full"
        />
      </div>

      {/* Solutions Grid */}
      {solutions.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredSolutions.map((solution) => (
            <Card
              key={solution.id}
              className="hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-800"
            >
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2 leading-tight">
                      <Lightbulb className="h-5 w-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0" />
                      {solution.title}
                    </CardTitle>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <Badge className={getTypeColor(solution.type)}>{solution.type}</Badge>
                      <Badge className={getEffectivenessColor(solution.effectiveness)}>
                        {solution.effectiveness} Effectiveness
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => openEditDialog(solution)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteSolution(solution.id)}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-4 text-sm">
                  {solution.imageUrls && solution.imageUrls.length > 0 && (
                    <div className="flex items-center justify-between p-2 bg-muted/40 rounded-md">
                      <span className="font-medium">
                        {solution.imageUrls.length} image{solution.imageUrls.length !== 1 ? "s" : ""}
                      </span>
                      {/* ✅ FIXED: Show Images button hover */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openImageModal(solution.imageUrls!)}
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
                    <p className="leading-relaxed">{solution.description}</p>
                  </div>

                  <div>
                    <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide mb-1">
                      Treatment Instructions
                    </h4>
                    <p className="leading-relaxed">{solution.treatment}</p>
                  </div>

                  {solution.targetDiseases && solution.targetDiseases.length > 0 && (
                    <div>
                      <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide mb-1">
                        Target Diseases
                      </h4>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {solution.targetDiseases.map((disease, index) => (
                          <Badge key={index} variant="outline" className="text-xs px-2 py-0.5">
                            {disease}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-4">
          <Lightbulb className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No solutions added yet</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Start by adding your first treatment solution to the database
          </p>
          <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add First Solution
          </Button>
        </div>
      )}

      {solutions.length > 0 && filteredSolutions.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No solutions found matching your search.</p>
        </div>
      )}

{/* Image Modal - Scrollbar Hidden */}
<Dialog open={isImageModalOpen} onOpenChange={setIsImageModalOpen}>
  <DialogContent
    className={`${getImageGridClass(selectedSolutionImages.length)} max-h-[90vh] p-0 overflow-y-auto`}
    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
  >
    <style jsx>{`
      div[style*="scrollbarWidth"]::-webkit-scrollbar {
        display: none;
      }
    `}</style>
    
    {/* Add proper DialogHeader with accessible description */}
    <DialogHeader className="sr-only">
      <DialogTitle>Image Gallery</DialogTitle>
      <DialogDescription>
        {selectedSolutionImages.length === 1 
          ? "Viewing solution image" 
          : `Viewing ${selectedSolutionImages.length} solution images`
        }
      </DialogDescription>
    </DialogHeader>
    
    <div className={`py-2 grid ${getImageGridClass(selectedSolutionImages.length).split(' ')[0]} gap-4`}>
      {selectedSolutionImages.map((url, index) => (
        <div
          key={index}
          className={`${getImageSizeClass(selectedSolutionImages.length)} rounded-lg overflow-hidden border-2 bg-card shadow-lg hover:shadow-xl transition-shadow`}
        >
          <img
            src={url}
            alt={`Solution image ${index + 1} of ${selectedSolutionImages.length}`}
            className="w-full h-full object-cover"
          />
        </div>
      ))}
    </div>
    
    <div className="flex justify-end p-4">
      {/* FIXED: Close button hover */}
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