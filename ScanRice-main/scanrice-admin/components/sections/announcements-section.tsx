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
import { Plus, Edit, Trash2, Search, Megaphone, Calendar, AlertTriangle } from "lucide-react"
import { db } from "@/lib/firebase"
import { collection, addDoc, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc, serverTimestamp } from "firebase/firestore"

interface Announcement {
  id: string
  title: string
  content: string
  type: "General" | "Alert" | "Update" | "Emergency"
  priority: "Low" | "Medium" | "High"
  publishDate: string
  expiryDate?: string
  isActive: boolean
  targetAudience: string
  createdAt?: any
}

interface AnnouncementsSectionProps {
  theme?: "light" | "dark";
}

export function AnnouncementsSection({theme}: AnnouncementsSectionProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null)
  const [newAnnouncement, setNewAnnouncement] = useState<Partial<Announcement>>({
    title: "",
    content: "",
    type: "General",
    priority: "Medium",
    publishDate: new Date().toISOString().split("T")[0],
    expiryDate: "",
    isActive: true,
    targetAudience: "",
  })

  useEffect(() => {
    const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"))
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const announcementsData: Announcement[] = []
      querySnapshot.forEach((doc) => {
        announcementsData.push({ id: doc.id, ...doc.data() } as Announcement)
      })
      setAnnouncements(announcementsData)
    })

    return () => unsubscribe()
  }, [])

  const filteredAnnouncements = announcements.filter(
    (announcement) =>
      announcement.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      announcement.content.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const openEditDialog = (announcement: Announcement) => {
    setEditingAnnouncement(announcement)
    setNewAnnouncement({
      title: announcement.title,
      content: announcement.content,
      type: announcement.type,
      priority: announcement.priority,
      publishDate: announcement.publishDate,
      expiryDate: announcement.expiryDate || "",
      isActive: announcement.isActive,
      targetAudience: announcement.targetAudience,
    })
    setIsEditDialogOpen(true)
  }

  const closeEditDialog = () => {
    setEditingAnnouncement(null)
    setNewAnnouncement({
      title: "",
      content: "",
      type: "General",
      priority: "Medium",
      publishDate: new Date().toISOString().split("T")[0],
      expiryDate: "",
      isActive: true,
      targetAudience: "",
    })
    setIsEditDialogOpen(false)
  }

  const handleAddAnnouncement = async () => {
    if (newAnnouncement.title && newAnnouncement.content && newAnnouncement.targetAudience) {
      try {
        await addDoc(collection(db, "announcements"), {
          title: newAnnouncement.title,
          content: newAnnouncement.content,
          type: newAnnouncement.type,
          priority: newAnnouncement.priority,
          publishDate: newAnnouncement.publishDate || new Date().toISOString().split("T")[0],
          expiryDate: newAnnouncement.expiryDate,
          isActive: newAnnouncement.isActive ?? true,
          targetAudience: newAnnouncement.targetAudience,
          createdAt: serverTimestamp(),
        })
        setNewAnnouncement({
          title: "",
          content: "",
          type: "General",
          priority: "Medium",
          publishDate: new Date().toISOString().split("T")[0],
          expiryDate: "",
          isActive: true,
          targetAudience: "",
        })
        setIsAddDialogOpen(false)
      } catch (error) {
        console.error("Error adding announcement:", error)
      }
    }
  }

  const handleUpdateAnnouncement = async () => {
    if (!editingAnnouncement) return;

    if (newAnnouncement.title && newAnnouncement.content && newAnnouncement.targetAudience) {
      try {
        const announcementUpdate = {
          title: newAnnouncement.title,
          content: newAnnouncement.content,
          type: newAnnouncement.type,
          priority: newAnnouncement.priority,
          publishDate: newAnnouncement.publishDate,
          expiryDate: newAnnouncement.expiryDate,
          isActive: newAnnouncement.isActive,
          targetAudience: newAnnouncement.targetAudience,
          updatedAt: serverTimestamp(),
        }

        const announcementRef = doc(db, "announcements", editingAnnouncement.id)
        await updateDoc(announcementRef, announcementUpdate)

        closeEditDialog()
      } catch (error) {
        console.error("Error updating announcement:", error)
      }
    }
  }

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await deleteDoc(doc(db, "announcements", id))
    } catch (error) {
      console.error("Error deleting announcement:", error)
    }
  }

  const toggleAnnouncementStatus = async (id: string) => {
    try {
      const announcement = announcements.find((a) => a.id === id)
      if (announcement) {
        await updateDoc(doc(db, "announcements", id), {
          isActive: !announcement.isActive,
        })
      }
    } catch (error) {
      console.error("Error updating announcement status:", error)
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "General":
        return "bg-blue-100 text-blue-800"
      case "Alert":
        return "bg-yellow-100 text-yellow-800"
      case "Update":
        return "bg-green-100 text-green-800"
      case "Emergency":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800"
      case "Medium":
        return "bg-yellow-100 text-yellow-800"
      case "Low":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Section - Responsive */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-foreground">Announcements</h2>
          <p className="text-muted-foreground">Manage public announcements and notifications</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Add Announcement
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl w-[95vw] sm:w-full">
            <DialogHeader>
              <DialogTitle>Add New Announcement</DialogTitle>
              <DialogDescription>Create a new announcement for farmers and stakeholders</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Announcement Title</Label>
                <Input
                  id="title"
                  value={newAnnouncement.title}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                  placeholder="Enter announcement title"
                />
              </div>
              {/* Responsive grid for form fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Type</Label>
                  <Select
                    value={newAnnouncement.type}
                    onValueChange={(value) =>
                      setNewAnnouncement({
                        ...newAnnouncement,
                        type: value as "General" | "Alert" | "Update" | "Emergency",
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="General">General</SelectItem>
                      <SelectItem value="Alert">Alert</SelectItem>
                      <SelectItem value="Update">Update</SelectItem>
                      <SelectItem value="Emergency">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={newAnnouncement.priority}
                    onValueChange={(value) =>
                      setNewAnnouncement({ ...newAnnouncement, priority: value as "Low" | "Medium" | "High" })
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
                <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                  <Label htmlFor="targetAudience">Target Audience</Label>
                  <Input
                    id="targetAudience"
                    value={newAnnouncement.targetAudience}
                    onChange={(e) => setNewAnnouncement({ ...newAnnouncement, targetAudience: e.target.value })}
                    placeholder="e.g., All Farmers"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="publishDate">Publish Date</Label>
                  <Input
                    id="publishDate"
                    type="date"
                    value={newAnnouncement.publishDate}
                    onChange={(e) => setNewAnnouncement({ ...newAnnouncement, publishDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expiryDate">Expiry Date (Optional)</Label>
                  <Input
                    id="expiryDate"
                    type="date"
                    value={newAnnouncement.expiryDate}
                    onChange={(e) => setNewAnnouncement({ ...newAnnouncement, expiryDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  value={newAnnouncement.content}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })}
                  placeholder="Enter announcement content"
                  rows={4}
                />
              </div>
              <div className="flex flex-col sm:flex-row justify-end gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setIsAddDialogOpen(false)}
                  className={`text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
                >
                  Cancel
                </Button>
                <Button onClick={handleAddAnnouncement}>Add Announcement</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Announcement Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl w-[95vw] sm:w-full">
          <DialogHeader>
            <DialogTitle>Edit Announcement</DialogTitle>
            <DialogDescription>Update the announcement details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Announcement Title</Label>
              <Input
                id="edit-title"
                value={newAnnouncement.title}
                onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                placeholder="Enter announcement title"
              />
            </div>
            {/* Responsive grid for edit form fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-type">Type</Label>
                <Select
                  value={newAnnouncement.type}
                  onValueChange={(value) =>
                    setNewAnnouncement({
                      ...newAnnouncement,
                      type: value as "General" | "Alert" | "Update" | "Emergency",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="General">General</SelectItem>
                    <SelectItem value="Alert">Alert</SelectItem>
                    <SelectItem value="Update">Update</SelectItem>
                    <SelectItem value="Emergency">Emergency</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-priority">Priority</Label>
                <Select
                  value={newAnnouncement.priority}
                  onValueChange={(value) =>
                    setNewAnnouncement({ ...newAnnouncement, priority: value as "Low" | "Medium" | "High" })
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
              <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                <Label htmlFor="edit-targetAudience">Target Audience</Label>
                <Input
                  id="edit-targetAudience"
                  value={newAnnouncement.targetAudience}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, targetAudience: e.target.value })}
                  placeholder="e.g., All Farmers"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-publishDate">Publish Date</Label>
                <Input
                  id="edit-publishDate"
                  type="date"
                  value={newAnnouncement.publishDate}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, publishDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-expiryDate">Expiry Date (Optional)</Label>
                <Input
                  id="edit-expiryDate"
                  type="date"
                  value={newAnnouncement.expiryDate}
                  onChange={(e) => setNewAnnouncement({ ...newAnnouncement, expiryDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-content">Content</Label>
              <Textarea
                id="edit-content"
                value={newAnnouncement.content}
                onChange={(e) => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })}
                placeholder="Enter announcement content"
                rows={4}
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="edit-isActive"
                checked={newAnnouncement.isActive}
                onChange={(e) => setNewAnnouncement({ ...newAnnouncement, isActive: e.target.checked })}
                className="rounded border-gray-300"
              />
              <Label htmlFor="edit-isActive" className="text-sm font-medium leading-none">
                Active Announcement
              </Label>
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={closeEditDialog}
                className={`text-foreground ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdateAnnouncement}>Update Announcement</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Search - Full width on mobile */}
      <div className="relative w-full">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search announcements..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 w-full"
        />
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {filteredAnnouncements.map((announcement) => (
          <Card
            key={announcement.id}
            className={`hover:shadow-md transition-shadow ${!announcement.isActive ? "opacity-60" : ""}`}
          >
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex-1">
                  <CardTitle className="text-lg flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex items-center gap-2">
                      <Megaphone className="h-5 w-5 text-blue-600" />
                      {announcement.title}
                    </div>
                    {!announcement.isActive && <Badge variant="secondary" className="mt-2 sm:mt-0 w-fit">Inactive</Badge>}
                  </CardTitle>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge className={getTypeColor(announcement.type)}>{announcement.type}</Badge>
                    <Badge className={getPriorityColor(announcement.priority)}>{announcement.priority} Priority</Badge>
                    <Badge variant="outline" className="break-words max-w-full">{announcement.targetAudience}</Badge>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 justify-start sm:justify-end">
                  <Button variant="ghost" size="sm" onClick={() => toggleAnnouncementStatus(announcement.id)} className="text-xs">
                    {announcement.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => openEditDialog(announcement)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteAnnouncement(announcement.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm break-words">{announcement.content}</p>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Published: {new Date(announcement.publishDate).toLocaleDateString()}
                  </div>
                  {announcement.expiryDate && (
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="h-4 w-4" />
                      Expires: {new Date(announcement.expiryDate).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredAnnouncements.length === 0 && searchTerm === "" && (
        <div className="text-center py-12">
          <Megaphone className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground mb-2">No announcements available</p>
          <p className="text-sm text-muted-foreground">Add your first announcement to get started</p>
        </div>
      )}

      {filteredAnnouncements.length === 0 && searchTerm !== "" && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No announcements found matching your search.</p>
        </div>
      )}
    </div>
  )
}