"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Search, MessageSquare, Star, Calendar, User, Reply, Trash2 } from "lucide-react"
import { db } from "@/lib/firebase"
import { collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc, serverTimestamp } from "firebase/firestore"

interface Feedback {
  id: string
  email: string
  feedback: string
  rating: number
  category: "Bug Report" | "Feature Request" | "General Feedback" | "Complaint" | "Suggestion"
  status: "New" | "In Progress" | "Resolved" | "Closed"
  response?: string
  respondedDate?: string
  responseDate?: string
  responseTimestamp?: string
  responseDateTime?: string
  respondedAt?: any
  adminResponse?: string
  hasResponse?: boolean
  responseAdded?: boolean
  createdAt?: any
  updatedAt?: any
  // Legacy fields for backward compatibility
  userName?: string
  userEmail?: string
  subject?: string
  message?: string
  priority?: "Low" | "Medium" | "High"
  submittedDate?: string
}

interface FeedbackSectionProps {
  theme?: "light" | "dark";
}

export function FeedbackSection({theme}: FeedbackSectionProps) {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null)
  const [isResponseDialogOpen, setIsResponseDialogOpen] = useState(false)
  const [responseText, setResponseText] = useState("")

  useEffect(() => {
    const q = query(collection(db, "feedback"), orderBy("createdAt", "desc"))
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const feedbackData: Feedback[] = []
      querySnapshot.forEach((doc) => {
        const data = doc.data()
        // Ensure we have all the fields we need
        const feedbackItem = {
          id: doc.id,
          ...data,
          // Ensure response fields are properly handled for both admin panel and mobile app
          response: data.response || data.adminResponse || null,
          adminResponse: data.adminResponse || data.response || null,
          respondedDate: data.respondedDate || data.responseDate || null,
          responseDate: data.responseDate || data.respondedDate || null,
          hasResponse: data.hasResponse || !!(data.response || data.adminResponse),
          responseAdded: data.responseAdded || !!(data.response || data.adminResponse),
        } as Feedback
        feedbackData.push(feedbackItem)
      })
      setFeedbacks(feedbackData)
    })

    return () => unsubscribe()
  }, [])

  const filteredFeedbacks = feedbacks.filter((feedback) => {
    const matchesSearch =
      (feedback.feedback?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (feedback.email?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (feedback.subject?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (feedback.userName?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (feedback.message?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
      (feedback.userEmail?.toLowerCase() || "").includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || feedback.status === statusFilter
    const matchesCategory = categoryFilter === "all" || feedback.category === categoryFilter

    return matchesSearch && matchesStatus && matchesCategory
  })

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, "feedback", id), {
        status: newStatus,
      })
    } catch (error) {
      console.error("Error updating feedback status:", error)
    }
  }

  const handleResponse = async () => {
    if (selectedFeedback && responseText.trim()) {
      try {
        const now = new Date()
        const responseDate = now.toISOString().split("T")[0]
        const responseTimestamp = now.toISOString()
        const responseDateTime = now.toLocaleString() // Human readable date/time
        
        const updateData = {
          response: responseText.trim(),
          respondedDate: responseDateTime, // Save full date/time instead of just date
          responseDate: responseDate, // Keep date only for compatibility
          responseTimestamp: responseTimestamp, // Keep ISO timestamp
          responseDateTime: responseDateTime, // Human readable format
          adminResponse: responseText.trim(), // Alternative field name for mobile app
          status: "Resolved",
          updatedAt: serverTimestamp(),
          hasResponse: true, // Boolean flag for mobile app
          responseAdded: true, // Additional flag
          respondedAt: now, // Additional timestamp field
        }
        
        console.log('Saving response with data:', updateData) // Debug log
        
        await updateDoc(doc(db, "feedback", selectedFeedback.id), updateData)
        
        setResponseText("")
        setIsResponseDialogOpen(false)
        setSelectedFeedback(null)
      } catch (error) {
        console.error("Error adding response:", error)
        alert("Failed to save response. Please try again.")
      }
    } else {
      alert("Please enter a response before submitting.")
    }
  }

  const handleDeleteFeedback = async (id: string) => {
    if (!confirm("Are you sure you want to delete this feedback?")) return;
    
    try {
      await deleteDoc(doc(db, "feedback", id))
    } catch (error) {
      console.error("Error deleting feedback:", error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "New":
        return "bg-blue-100 text-blue-800"
      case "In Progress":
        return "bg-yellow-100 text-yellow-800"
      case "Resolved":
        return "bg-green-100 text-green-800"
      case "Closed":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Bug Report":
        return "bg-red-100 text-red-800"
      case "Feature Request":
        return "bg-purple-100 text-purple-800"
      case "General Feedback":
        return "bg-green-100 text-green-800"
      case "Complaint":
        return "bg-orange-100 text-orange-800"
      case "Suggestion":
        return "bg-blue-100 text-blue-800"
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

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star key={i} className={`h-4 w-4 ${i < rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
    ))
  }

  return (
    <div className="space-y-4 sm:space-y-6 w-full">
      {/* Header Section */}
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-foreground">User Feedback</h2>
          <p className="text-muted-foreground">Manage user feedback, reviews, and support requests</p>
        </div>
  <div className="flex gap-2 mt-2 sm:mt-0">
          <Badge variant="outline" className="gap-1">
            <MessageSquare className="h-3 w-3" />
            {feedbacks.filter((f) => f.status === "New").length} New
          </Badge>
          <Badge variant="outline" className="gap-1">
            Total: {feedbacks.length}
          </Badge>
        </div>
      </div>

      {/* Filters */}
  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
  <div className="relative w-full sm:flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search feedback..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 w-full"
          />
        </div>
  <div className="flex flex-row gap-2 w-full sm:w-auto">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="New">New</SelectItem>
              <SelectItem value="In Progress">In Progress</SelectItem>
              <SelectItem value="Resolved">Resolved</SelectItem>
              <SelectItem value="Closed">Closed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="Bug Report">Bug Report</SelectItem>
              <SelectItem value="Feature Request">Feature Request</SelectItem>
              <SelectItem value="General Feedback">General Feedback</SelectItem>
              <SelectItem value="Complaint">Complaint</SelectItem>
              <SelectItem value="Suggestion">Suggestion</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Feedback List */}
  <div className="space-y-4">
        {filteredFeedbacks.map((feedback) => (
          <Card key={feedback.id} className="hover:shadow-md transition-shadow rounded-lg border p-2 sm:p-4 bg-white dark:bg-gray-900">
            <CardHeader className="p-2 sm:p-4">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-base sm:text-lg flex items-center gap-2 truncate">
                    <MessageSquare className="h-5 w-5 text-blue-600" />
                    {feedback.subject || 'User Feedback'}
                  </CardTitle>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-2">
                    <div className="flex items-center gap-1">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-xs sm:text-sm text-muted-foreground truncate max-w-[120px] sm:max-w-none">{feedback.userName || feedback.email}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {renderStars(feedback.rating)}
                      <span className="text-xs sm:text-sm text-muted-foreground ml-1">({feedback.rating}/5)</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge className={getStatusColor(feedback.status)}>{feedback.status}</Badge>
                    <Badge className={getCategoryColor(feedback.category)}>{feedback.category}</Badge>
                    {feedback.priority && (
                      <Badge className={getPriorityColor(feedback.priority)}>{feedback.priority} Priority</Badge>
                    )}
                    {(() => {
                      const hasResponse = (feedback.response && feedback.response.trim() !== '') || 
                                         (feedback.adminResponse && feedback.adminResponse.trim() !== '') ||
                                         feedback.hasResponse || 
                                         feedback.responseAdded
                      
                      return hasResponse && (
                        <Badge className="bg-green-100 text-green-800 gap-1">
                          <Reply className="h-3 w-3" />
                          Responded
                        </Badge>
                      )
                    })()}
                  </div>
                </div>
                <div className="flex flex-row gap-1 justify-end lg:justify-start mt-2 sm:mt-0">
                  <Select value={feedback.status} onValueChange={(value) => handleStatusChange(feedback.id, value)}>
                    <SelectTrigger className="w-full sm:w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="New">New</SelectItem>
                      <SelectItem value="In Progress">In Progress</SelectItem>
                      <SelectItem value="Resolved">Resolved</SelectItem>
                      <SelectItem value="Closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedFeedback(feedback)
                      setResponseText(feedback.response || feedback.adminResponse || "")
                      setIsResponseDialogOpen(true)
                    }}
                  >
                    <Reply className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteFeedback(feedback.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-2 sm:p-4">
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-xs sm:text-sm text-muted-foreground">Message</h4>
                  <p className="text-xs sm:text-sm break-words whitespace-pre-line">{feedback.feedback || feedback.message}</p>
                </div>
                {/* Display response if it exists and is not empty */}
                {(() => {
                  const responseText = feedback.response || feedback.adminResponse
                  const responseExists = responseText && String(responseText).trim() !== ''
                  
                  if (!responseExists) return null
                  
                  return (
                    <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Reply className="h-4 w-4 text-green-600" />
                        <h4 className="font-medium text-sm text-green-800">Admin Response</h4>
                      </div>
                      <p className="text-sm text-green-700 mb-2">{String(responseText)}</p>
                      <div className="flex items-center gap-1 text-xs text-green-600">
                        <Calendar className="h-3 w-3" />
                        Responded on {(() => {
                          try {
                            // Priority order: most precise timestamp first
                            if (feedback.responseTimestamp) {
                              const date = new Date(feedback.responseTimestamp);
                              return date.toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                              });
                            }
                            if (feedback.responseDateTime) {
                              return feedback.responseDateTime;
                            }
                            if (feedback.respondedAt && feedback.respondedAt.toDate) {
                              const date = new Date(feedback.respondedAt.toDate());
                              return date.toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                              });
                            }
                            if (feedback.updatedAt && feedback.updatedAt.toDate) {
                              const date = new Date(feedback.updatedAt.toDate());
                              return date.toLocaleString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                              });
                            }
                            if (feedback.respondedDate) {
                              // Try to parse respondedDate - might be a full datetime string
                              const date = new Date(feedback.respondedDate);
                              if (!isNaN(date.getTime())) {
                                return date.toLocaleString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true
                                });
                              }
                              return feedback.respondedDate;
                            }
                            if (feedback.responseDate) {
                              const date = new Date(feedback.responseDate);
                              return date.toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              });
                            }
                            return 'Recent';
                          } catch (error) {
                            console.error('Date parsing error:', error);
                            return 'Recent';
                          }
                        })()}
                      </div>
                    </div>
                  )
                })()}

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span className="truncate">Submitted: {(() => {
                      try {
                        if (feedback.createdAt && feedback.createdAt.toDate) {
                          return new Date(feedback.createdAt.toDate()).toLocaleDateString()
                        } else if (feedback.createdAt) {
                          return new Date(feedback.createdAt).toLocaleDateString()
                        } else if (feedback.submittedDate) {
                          return new Date(feedback.submittedDate).toLocaleDateString()
                        }
                        return 'Unknown date'
                      } catch (error) {
                        return 'Unknown date'
                      }
                    })()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span className="truncate">{feedback.email || feedback.userEmail}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {feedbacks.length === 0 ? (
        <div className="text-center py-12">
          <MessageSquare className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No feedback available</h3>
          <p className="text-muted-foreground mb-4">
            User feedback will appear here when submitted
          </p>
        </div>
      ) : filteredFeedbacks.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No feedback found matching your criteria.
          </p>
        </div>
      )}

      {/* Response Dialog */}
      <Dialog open={isResponseDialogOpen} onOpenChange={setIsResponseDialogOpen}>
        <DialogContent className="max-w-2xl mx-2 sm:mx-4 lg:mx-auto w-[calc(100vw-1rem)] sm:w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-4">
            <DialogTitle className="text-base sm:text-lg">Respond to Feedback</DialogTitle>
            <DialogDescription className="text-sm">
              {selectedFeedback && `Responding to feedback by ${selectedFeedback.userName || selectedFeedback.email}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedFeedback && (
              <div className="bg-muted/50 p-3 rounded-lg">
                <h4 className="font-medium text-xs sm:text-sm text-muted-foreground">Original Message</h4>
                <p className="text-xs sm:text-sm break-words whitespace-pre-wrap">{selectedFeedback.feedback || selectedFeedback.message}</p>
              </div>
            )}
            <div className="space-y-2">
              <label htmlFor="response" className="text-sm font-medium">
                Your Response
              </label>
              <Textarea
                id="response"
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Enter your response to the user..."
                rows={4}
                className="min-h-[100px] resize-y text-base"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-end pt-2">
              <Button 
                variant="outline" 
                onClick={() => setIsResponseDialogOpen(false)}
                className={`w-full sm:w-auto order-2 sm:order-1 ${theme === "dark" ? "hover:bg-gray-800 hover:text-white" : ""}`}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleResponse}
                className="w-full sm:w-auto order-1 sm:order-2"
              >
                Send Response
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}