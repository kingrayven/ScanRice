"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Plus, Edit, Trash2, Search, Sprout, Calendar, Droplets, AlertCircle, Shield, X, List } from "lucide-react"
import { db, auth } from "@/lib/firebase"
import { collection, addDoc, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import { set } from "date-fns"

interface PlantingInfo {
  id: string
  title: string
  variety: string
  season: "Wet" | "Dry" | "Both"
  plantingPeriod: string
  harvestPeriod: string
  waterRequirement: string
  soilType: string
  instructions: string
  tips: string[]
  createdAt?: any
}

interface PlantingInfoSectionProps {
  theme?: "light" | "dark";
}

export function PlantingInfoSection({ theme }: PlantingInfoSectionProps) {
  const [plantingInfos, setPlantingInfos] = useState<PlantingInfo[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [editingPlantingInfo, setEditingPlantingInfo] = useState<PlantingInfo | null>(null)
  const [newPlantingInfo, setNewPlantingInfo] = useState<Partial<PlantingInfo>>({
    title: "",
    variety: "",
    season: "Both",
    plantingPeriod: "",
    harvestPeriod: "",
    waterRequirement: "",
    soilType: "",
    instructions: "",
    tips: [],
  })

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setIsAuthenticated(!!user)
      if (!user) {
        setError("Please log in to access planting information.")
        setIsLoading(false)
        return
      }

      const q = query(collection(db, "plantingInfo"), orderBy("createdAt", "desc"))
      const unsubscribe = onSnapshot(
        q,
        (querySnapshot) => {
          const plantingInfoData: PlantingInfo[] = []
          querySnapshot.forEach((doc) => {
            plantingInfoData.push({ id: doc.id, ...doc.data() } as PlantingInfo)
          })
          setPlantingInfos(plantingInfoData)
          setError(null)
          setIsLoading(false)
        },
        (error) => {
          console.error("Error fetching planting info:", error)
          if (error.code === "permission-denied") {
            setError(
              "Database access denied. Please configure Firestore security rules to allow authenticated users to read/write to the 'plantingInfo' collection.",
            )
          } else {
            setError(`Error loading planting information: ${error.message}`)
          }
          setIsLoading(false)
        },
      )

      return () => unsubscribe()
    })

    return () => unsubscribeAuth()
  }, [])

  const filteredPlantingInfos = plantingInfos.filter(
    (info) =>
      info.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      info.variety.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const openEditDialog = (plantingInfo: PlantingInfo) => {
    setEditingPlantingInfo(plantingInfo)
    setNewPlantingInfo({
      title: plantingInfo.title,
      variety: plantingInfo.variety,
      season: plantingInfo.season,
      plantingPeriod: plantingInfo.plantingPeriod,
      harvestPeriod: plantingInfo.harvestPeriod,
      waterRequirement: plantingInfo.waterRequirement,
      soilType: plantingInfo.soilType,
      instructions: plantingInfo.instructions,
      tips: plantingInfo.tips || [],
    })
    setIsEditDialogOpen(true)
  }

  const closeEditDialog = () => {
    setEditingPlantingInfo(null)
    setNewPlantingInfo({
      title: "",
      variety: "",
      season: "Both",
      plantingPeriod: "",
      harvestPeriod: "",
      waterRequirement: "",
      soilType: "",
      instructions: "",
      tips: [],
    })
    setIsEditDialogOpen(false)
  }

  const handleAddPlantingInfo = async () => {
    if (!newPlantingInfo.title || !newPlantingInfo.variety || !newPlantingInfo.instructions) {
      setError("Title, variety, and instructions are required.")
      return;
    }

    if (!isAuthenticated) {
      setError("Please log in to add planting information.")
      return
    }

    try {
      await addDoc(collection(db, "plantingInfo"), {
        title: newPlantingInfo.title,
        variety: newPlantingInfo.variety,
        season: newPlantingInfo.season,
        plantingPeriod: newPlantingInfo.plantingPeriod || "",
        harvestPeriod: newPlantingInfo.harvestPeriod || "",
        waterRequirement: newPlantingInfo.waterRequirement || "",
        soilType: newPlantingInfo.soilType || "",
        instructions: newPlantingInfo.instructions,
        tips: newPlantingInfo.tips || [],
        createdAt: serverTimestamp(),
      })
      setNewPlantingInfo({
        title: "",
        variety: "",
        season: "Both",
        plantingPeriod: "",
        harvestPeriod: "",
        waterRequirement: "",
        soilType: "",
        instructions: "",
        tips: [],
      })
      setIsAddDialogOpen(false)
      setError(null)
    } catch (error: any) {
      console.error("Error adding planting info:", error.message)
      if (error.code === "permission-denied") {
        setError(
          "Permission denied. Please configure Firestore security rules to allow authenticated users to write to the 'plantingInfo' collection.",
        )
      } else {
        setError(`Error adding planting information: ${error.message}`)
      }
    }
  }

  const handleUpdatePlantingInfo = async () => {
    if (!editingPlantingInfo) return;

    if (!newPlantingInfo.title || !newPlantingInfo.variety || !newPlantingInfo.instructions) {
      setError("Title, variety, and instructions are required.")
      return;
    }

    if (!isAuthenticated) {
      setError("Please log in to update planting information.")
      return
    }

    try {
      const plantingInfoUpdate = {
        title: newPlantingInfo.title,
        variety: newPlantingInfo.variety,
        season: newPlantingInfo.season,
        plantingPeriod: newPlantingInfo.plantingPeriod || "",
        harvestPeriod: newPlantingInfo.harvestPeriod || "",
        waterRequirement: newPlantingInfo.waterRequirement || "",
        soilType: newPlantingInfo.soilType || "",
        instructions: newPlantingInfo.instructions,
        tips: newPlantingInfo.tips || [],
        updatedAt: serverTimestamp(),
      }

      const plantingInfoRef = doc(db, "plantingInfo", editingPlantingInfo.id)
      await updateDoc(plantingInfoRef, plantingInfoUpdate)

      closeEditDialog()
      setError(null)
    } catch (error: any) {
      console.error("Error updating planting info:", error.message)
      if (error.code === "permission-denied") {
        setError(
          "Permission denied. Please configure Firestore security rules to allow authenticated users to write to the 'plantingInfo' collection.",
        )
      } else {
        setError(`Error updating planting information: ${error.message}`)
      }
    }
  }

  const handleDeletePlantingInfo = async (id: string) => {
    if (!isAuthenticated) {
      setError("Please log in to delete planting information.")
      return
    }

    if (!confirm("Are you sure you want to delete this planting guide?")) return;

    try {
      await deleteDoc(doc(db, "plantingInfo", id))
      setError(null)
    } catch (error: any) {
      console.error("Error deleting planting info:", error)
      if (error.code === "permission-denied") {
        setError(
          "Permission denied. Please configure Firestore security rules to allow authenticated users to delete from the 'plantingInfo' collection.",
        )
      } else {
        setError(`Error deleting planting information: ${error.message}`)
      }
    }
  }

  const addTip = () => {
    setNewPlantingInfo({
      ...newPlantingInfo,
      tips: [...(newPlantingInfo.tips || []), ""]
    })
  }

  const updateTip = (index: number, value: string) => {
    const updatedTips = [...(newPlantingInfo.tips || [])]
    updatedTips[index] = value
    setNewPlantingInfo({
      ...newPlantingInfo,
      tips: updatedTips
    })
  }

  const removeTip = (index: number) => {
    const updatedTips = [...(newPlantingInfo.tips || [])]
    updatedTips.splice(index, 1)
    setNewPlantingInfo({
      ...newPlantingInfo,
      tips: updatedTips
    })
  }

  const getSeasonColor = (season: string) => {
    switch (season) {
      case "Wet":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200"
      case "Dry":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200"
      case "Both":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800/50 dark:text-gray-200"
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading planting information...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            {error.includes("security rules") && (
              <div className="flex items-center gap-2 text-xs">
                <Shield className="h-3 w-3" />
                <span>Configure Firestore Rules</span>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold text-foreground truncate">Planting Information</h2>
          <p className="text-muted-foreground truncate">Manage rice variety planting guides and cultivation practices</p>
        </div>
        {isAuthenticated && (
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 w-full sm:w-auto">
                <Plus className="h-4 w-4" />
                Add Planting Guide
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto mx-2 sm:mx-auto">
              <DialogHeader>
                <DialogTitle className="text-lg sm:text-xl">Add New Planting Guide</DialogTitle>
                <DialogDescription className="text-sm sm:text-base">Add a new rice variety planting guide</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 sm:space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-sm font-medium">Guide Title *</Label>
                    <Input
                      id="title"
                      value={newPlantingInfo.title}
                      onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, title: e.target.value })}
                      placeholder="Enter guide title"
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="variety" className="text-sm font-medium">Rice Variety *</Label>
                    <Input
                      id="variety"
                      value={newPlantingInfo.variety}
                      onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, variety: e.target.value })}
                      placeholder="Enter rice variety"
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="season" className="text-sm font-medium">Growing Season</Label>
                    <Select
                      value={newPlantingInfo.season}
                      onValueChange={(value) =>
                        setNewPlantingInfo({ ...newPlantingInfo, season: value as "Wet" | "Dry" | "Both" })
                      }
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Wet">Wet Season</SelectItem>
                        <SelectItem value="Dry">Dry Season</SelectItem>
                        <SelectItem value="Both">Both Seasons</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="plantingPeriod" className="text-sm font-medium">Planting Period</Label>
                    <Input
                      id="plantingPeriod"
                      value={newPlantingInfo.plantingPeriod}
                      onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, plantingPeriod: e.target.value })}
                      placeholder="e.g., June-July"
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="harvestPeriod" className="text-sm font-medium">Harvest Period</Label>
                    <Input
                      id="harvestPeriod"
                      value={newPlantingInfo.harvestPeriod}
                      onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, harvestPeriod: e.target.value })}
                      placeholder="e.g., 110-115 days"
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="waterRequirement" className="text-sm font-medium">Water Requirement</Label>
                    <Input
                      id="waterRequirement"
                      value={newPlantingInfo.waterRequirement}
                      onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, waterRequirement: e.target.value })}
                      placeholder="e.g., 1200-1500mm"
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="soilType" className="text-sm font-medium">Soil Type</Label>
                  <Input
                    id="soilType"
                    value={newPlantingInfo.soilType}
                    onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, soilType: e.target.value })}
                    placeholder="e.g., Clay loam soil"
                    className="text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="instructions" className="text-sm font-medium">Planting Instructions *</Label>
                  <Textarea
                    id="instructions"
                    value={newPlantingInfo.instructions}
                    onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, instructions: e.target.value })}
                    placeholder="Enter detailed planting instructions"
                    rows={3}
                    className="min-h-[80px] sm:min-h-[120px] text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="tips">Tips & Recommendations</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addTip}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add Tip
                    </Button>
                  </div>
                  {newPlantingInfo.tips?.map((tip, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={tip}
                        onChange={(e) => updateTip(index, e.target.value)}
                        placeholder={`Tip ${index + 1}`}
                        className="flex-1 min-w-0"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeTip(index)}
                        className="flex-shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setIsAddDialogOpen(false)}
                    className={`text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleAddPlantingInfo}>Add Guide</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Edit Planting Guide Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Planting Guide</DialogTitle>
            <DialogDescription>Update the rice variety planting guide</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Guide Title *</Label>
                <Input
                  id="edit-title"
                  value={newPlantingInfo.title}
                  onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, title: e.target.value })}
                  placeholder="Enter guide title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-variety">Rice Variety *</Label>
                <Input
                  id="edit-variety"
                  value={newPlantingInfo.variety}
                  onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, variety: e.target.value })}
                  placeholder="Enter rice variety"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-season">Growing Season</Label>
                <Select
                  value={newPlantingInfo.season}
                  onValueChange={(value) =>
                    setNewPlantingInfo({ ...newPlantingInfo, season: value as "Wet" | "Dry" | "Both" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Wet">Wet Season</SelectItem>
                    <SelectItem value="Dry">Dry Season</SelectItem>
                    <SelectItem value="Both">Both Seasons</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-plantingPeriod">Planting Period</Label>
                <Input
                  id="edit-plantingPeriod"
                  value={newPlantingInfo.plantingPeriod}
                  onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, plantingPeriod: e.target.value })}
                  placeholder="e.g., June-July"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-harvestPeriod">Harvest Period</Label>
                <Input
                  id="edit-harvestPeriod"
                  value={newPlantingInfo.harvestPeriod}
                  onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, harvestPeriod: e.target.value })}
                  placeholder="e.g., 110-115 days"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-waterRequirement">Water Requirement</Label>
                <Input
                  id="edit-waterRequirement"
                  value={newPlantingInfo.waterRequirement}
                  onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, waterRequirement: e.target.value })}
                  placeholder="e.g., 1200-1500mm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-soilType">Soil Type</Label>
                <Input
                  id="edit-soilType"
                  value={newPlantingInfo.soilType}
                  onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, soilType: e.target.value })}
                  placeholder="e.g., Clay loam soil"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-instructions">Planting Instructions *</Label>
              <Textarea
                id="edit-instructions"
                value={newPlantingInfo.instructions}
                onChange={(e) => setNewPlantingInfo({ ...newPlantingInfo, instructions: e.target.value })}
                placeholder="Enter detailed planting instructions"
                rows={4}
                className="min-h-[120px]"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-tips">Tips & Recommendations</Label>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  onClick={addTip}
                  className={theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Tip
                </Button>
              </div>
              {newPlantingInfo.tips?.map((tip, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={tip}
                    onChange={(e) => updateTip(index, e.target.value)}
                    placeholder={`Tip ${index + 1}`}
                    className="flex-1 min-w-0"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => removeTip(index)}
                    className="flex-shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <Button 
                variant="outline" 
                onClick={closeEditDialog}
                className={`text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdatePlantingInfo}>Update Guide</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="relative max-w-md w-full">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search planting guides..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 w-full"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        {filteredPlantingInfos.map((info) => (
          <Card key={info.id} className="hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-800">
            <CardHeader className="pb-2 sm:pb-3">
              <div className="flex flex-col gap-2 sm:gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base sm:text-lg font-semibold flex items-start gap-2 leading-tight">
                      <Sprout className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                      <span className="break-words text-sm sm:text-base">{info.title}</span>
                    </CardTitle>
                  </div>
                  {isAuthenticated && (
                    <div className="flex gap-1 ml-2">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-7 w-7 sm:h-8 sm:w-8 p-0"
                        onClick={() => openEditDialog(info)}
                      >
                        <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeletePlantingInfo(info.id)}
                        className="h-7 w-7 sm:h-8 sm:w-8 p-0 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                      </Button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1 sm:gap-2 min-w-0">
                  <Badge variant="outline" className="text-xs px-2 py-0.5">{info.variety}</Badge>
                  <Badge className={`${getSeasonColor(info.season)} text-xs px-2 py-0.5`}>{info.season} Season</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0 px-3 sm:px-6">
              <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm">
                <div className="space-y-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">Planting Period</h4>
                        <p className="mt-1 break-words text-xs sm:text-sm leading-relaxed">{info.plantingPeriod}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">Harvest Period</h4>
                        <p className="mt-1 break-words text-xs sm:text-sm leading-relaxed">{info.harvestPeriod}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <Droplets className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">Water Requirement</h4>
                        <p className="mt-1 break-words text-xs sm:text-sm leading-relaxed">{info.waterRequirement}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">Soil Type</h4>
                      <p className="mt-1 break-words text-xs sm:text-sm leading-relaxed">{info.soilType}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-1 min-w-0">
                  <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">Instructions</h4>
                  <p className="mt-1 break-words text-xs sm:text-sm leading-relaxed">{info.instructions}</p>
                </div>
                {info.tips && info.tips.length > 0 && (
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <List className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <h4 className="font-medium text-xs text-muted-foreground uppercase tracking-wide">Tips & Recommendations</h4>
                        <ul className="space-y-1 mt-1 ml-2">
                          {info.tips.map((tip, index) => (
                            <li key={index} className="break-words text-xs sm:text-sm leading-relaxed list-disc">
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredPlantingInfos.length === 0 && searchTerm === "" && !error && (
        <div className="text-center py-16 px-4">
          <Sprout className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No planting guides available</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            Add your first planting guide to get started
          </p>
          {isAuthenticated && (
            <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Add First Guide
            </Button>
          )}
        </div>
      )}

      {filteredPlantingInfos.length === 0 && searchTerm !== "" && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No planting guides found matching your search.</p>
        </div>
      )}
    </div>
  )
}