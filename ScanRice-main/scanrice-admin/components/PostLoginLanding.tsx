import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User } from 'firebase/auth';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface PostLoginLandingProps {
  onProceed: () => void;
  user: User | null;
}

const backgroundImages = [
  '/images/rimg1.jpg',
  '/images/rimg2.jpg',
  '/images/rimg3.jpg',
  '/images/agpt.png'
];

const fallbackBackground = 'linear-gradient(135deg, #0c4a6e 0%, #075985 50%, #0c4a6e 100%)';

// Modal Component
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden animate-in fade-in-90 zoom-in-90">
        {/* Modal Header */}
        <div className="bg-primary px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {/* Modal Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          {children}
        </div>
      </div>
    </div>
  );
};

const PostLoginLanding: React.FC<PostLoginLandingProps> = ({ onProceed, user }) => {
  const [currentBg, setCurrentBg] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set());
  const [isMobile, setIsMobile] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const howToUseRef = useRef<HTMLDivElement>(null);

  // System modules data - using exact same icons and content from original code
  const systemModules = [
    {
      id: 'disease',
      title: 'Disease Database',
      icon: (
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      color: 'bg-green-500/20 hover:border-green-500/30',
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            Comprehensive database for hybrid rice diseases: Blast, Bacterial Blight, and Brown Spot. 
            Manage image datasets for AI training and machine learning model updates.
          </p>
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <h4 className="font-semibold text-green-900 mb-2">Key Features</h4>
            <ul className="text-green-700 space-y-1 text-sm">
              <li>• Comprehensive disease documentation</li>
              <li>• Image database management</li>
              <li>• AI training datasets</li>
              <li>• Machine learning model updates</li>
              <li>• Disease pattern analysis</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'solutions',
      title: 'Solution Repository',
      icon: (
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'bg-blue-500/20 hover:border-blue-500/30',
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            Tested and proven solutions for rice diseases. Provide immediate treatment recommendations 
            to farmers through the mobile application based on AI diagnosis.
          </p>
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-2">Key Features</h4>
            <ul className="text-blue-700 space-y-1 text-sm">
              <li>• Immediate treatment recommendations</li>
              <li>• Mobile app integration</li>
              <li>• AI-based diagnosis deployment</li>
              <li>• Solution effectiveness tracking</li>
              <li>• Farmer feedback system</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'guides',
      title: 'Planting Guides',
      icon: (
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'bg-amber-500/20 hover:border-amber-500/30',
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            Comprehensive planting information and cultivation guides specifically tailored for 
            hybrid rice varieties in Tagudin's agricultural conditions.
          </p>
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
            <h4 className="font-semibold text-amber-900 mb-2">Key Features</h4>
            <ul className="text-amber-700 space-y-1 text-sm">
              <li>• Hybrid rice cultivation guides</li>
              <li>• Regional agricultural adaptation</li>
              <li>• Seasonal planting schedules</li>
              <li>• Best practices documentation</li>
              <li>• Local condition optimization</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'comms',
      title: 'Farmer Communications',
      icon: (
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
        </svg>
      ),
      color: 'bg-purple-500/20 hover:border-purple-500/30',
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            Broadcast important announcements, weather alerts, and farming advisories to registered 
            farmers. Receive and manage feedback from the agricultural community.
          </p>
          <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
            <h4 className="font-semibold text-purple-900 mb-2">Key Features</h4>
            <ul className="text-purple-700 space-y-1 text-sm">
              <li>• Broadcast announcements system</li>
              <li>• Weather alerts and advisories</li>
              <li>• Farmer feedback management</li>
              <li>• Community engagement tools</li>
              <li>• Real-time communication</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'admin',
      title: 'Admin Moderation (RBAC)',
      icon: (
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      color: 'bg-red-500/20 hover:border-red-500/30',
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            Role-Based Access Control system for municipal staff. Manage permissions, user roles, 
            and ensure proper data governance across the agricultural support system.
          </p>
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <h4 className="font-semibold text-red-900 mb-2">Key Features</h4>
            <ul className="text-red-700 space-y-1 text-sm">
              <li>• Role-Based Access Control</li>
              <li>• User permission management</li>
              <li>• Data governance enforcement</li>
              <li>• Municipal staff coordination</li>
              <li>• System security protocols</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'ai',
      title: 'AI-Powered Disease Detection',
      icon: (
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      ),
      color: 'bg-blue-500/20 hover:border-blue-500/30',
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            <span className="font-medium">TensorFlow Lite Integration:</span> Mobile application uses machine learning 
            to analyze hybrid rice images, comparing them against our disease database to provide instant, 
            accurate diagnoses and recommended solutions to Tagudin farmers.
          </p>
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h4 className="font-semibold text-blue-900 mb-2">Technical Features</h4>
            <ul className="text-blue-700 space-y-1 text-sm">
              <li>• TensorFlow Lite integration</li>
              <li>• Machine learning image analysis</li>
              <li>• Instant disease diagnosis</li>
              <li>• Database comparison system</li>
              <li>• Mobile app deployment</li>
            </ul>
          </div>
        </div>
      )
    },
    {
      id: 'municipal',
      title: 'Municipal System Notice',
      icon: (
        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
      color: 'bg-destructive/20 hover:border-destructive/30',
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">
            <span className="font-medium">Official Municipal Agriculture System:</span> Contains sensitive agricultural 
            data and farmer information. Unauthorized access or disclosure violates municipal ordinances 
            and national data privacy laws. For authorized personnel of Tagudin, Ilocos Sur only.
          </p>
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <h4 className="font-semibold text-red-900 mb-2">Security Compliance</h4>
            <ul className="text-red-700 space-y-1 text-sm">
              <li>• Official municipal system designation</li>
              <li>• Data privacy law compliance</li>
              <li>• Authorized personnel access only</li>
              <li>• Municipal ordinance adherence</li>
              <li>• Sensitive data protection</li>
            </ul>
          </div>
        </div>
      )
    }
  ];

  // How to Use Modal Content
  const howToUseContent = (
    <div className="max-w-5xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
        {/* Step 1: Dashboard Navigation */}
        <div className="border-l-4 border-primary pl-4 py-1">
          <h3 className="font-semibold text-foreground text-lg sm:text-xl mb-2">1. Navigate the Dashboard</h3>
          <ul className="text-muted-foreground space-y-2 text-sm sm:text-base">
            <li className="flex items-start">
              <span className="text-primary mr-2">•</span>
              <span>Access the main dashboard to view system statistics and recent activities</span>
            </li>
            <li className="flex items-start">
              <span className="text-primary mr-2">•</span>
              <span>Use the sidebar navigation to access different modules (Disease Database, Solutions, Planting Guides)</span>
            </li>
            <li className="flex items-start">
              <span className="text-primary mr-2">•</span>
              <span>Check the notification center for urgent farmer reports or system alerts</span>
            </li>
          </ul>
        </div>
        {/* Step 2: Disease Management */}
        <div className="border-l-4 border-green-500 pl-4 py-1">
          <h3 className="font-semibold text-foreground text-lg sm:text-xl mb-2">2. Manage Rice Diseases</h3>
          <ul className="text-muted-foreground space-y-2 text-sm sm:text-base">
            <li className="flex items-start">
              <span className="text-green-500 mr-2">•</span>
              <span>Add new disease cases to the database with images and farmer details.</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-500 mr-2">•</span>
              <span>Review AI-generated disease diagnoses from farmer submissions.</span>
            </li>
            <li className="flex items-start">
              <span className="text-green-500 mr-2">•</span>
              <span>Update disease information with latest research and treatment protocols.</span>
            </li>
          </ul>
        </div>
        {/* Step 3: Solution Deployment */}
        <div className="border-l-4 border-blue-500 pl-4 py-1">
          <h3 className="font-semibold text-foreground text-lg sm:text-xl mb-2">3. Deploy Solutions</h3>
          <ul className="text-muted-foreground space-y-2 text-sm sm:text-base">
            <li className="flex items-start">
              <span className="text-blue-500 mr-2">•</span>
              <span>Assign appropriate treatments based on disease diagnosis.</span>
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 mr-2">•</span>
              <span>Send solution recommendations directly to farmers via the mobile app.</span>
            </li>
            <li className="flex items-start">
              <span className="text-blue-500 mr-2">•</span>
              <span>Track solution effectiveness through follow-up reports using feedbacks.</span>
            </li>
          </ul>
        </div>
        {/* Step 4: Farmer Communication */}
        <div className="border-l-4 border-purple-500 pl-4 py-1">
          <h3 className="font-semibold text-foreground text-lg sm:text-xl mb-2">4. Communicate with Farmers</h3>
          <ul className="text-muted-foreground space-y-2 text-sm sm:text-base">
            <li className="flex items-start">
              <span className="text-purple-500 mr-2">•</span>
              <span>Send announcements and farming advisories through the broadcast system.</span>
            </li>
            <li className="flex items-start">
              <span className="text-purple-500 mr-2">•</span>
              <span>Respond to farmer inquiries and support requests.</span>
            </li>
            <li className="flex items-start">
              <span className="text-purple-500 mr-2">•</span>
              <span>Share planting guides and best practices for hybrid rice cultivation.</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
        <div className="flex items-start">
          <svg 
            className="w-5 h-5 text-primary mt-0.5 flex-shrink-0 mr-2" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
            />
          </svg>
          <p className="text-muted-foreground text-sm sm:text-base">
            <span className="font-medium">Pro Tip:</span> Always verify AI diagnoses with field observations before deploying solutions. 
            The system is designed to assist, not replace, your agricultural expertise.
          </p>
        </div>
      </div>
    </div>
  );

  // Modal handlers
  const openModal = (modalId: string) => {
    setActiveModal(modalId);
  };

  const closeModal = () => {
    setActiveModal(null);
  };

  // Ensure we're in browser environment
  useEffect(() => {
    setIsClient(true);
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Preload background images
  useEffect(() => {
    const loadImages = () => {
      backgroundImages.forEach((src, index) => {
        const img = new Image();
        img.src = src;
        img.onload = () => {
          setLoadedImages(prev => new Set(prev).add(index));
        };
        img.onerror = () => {
          console.warn(`Failed to load background image: ${src}`);
        };
      });
    };
    if (isClient) {
      loadImages();
    }
  }, [isClient]);

  // Cycle through backgrounds
  useEffect(() => {
    if (!isClient) return;
    const intervalTime = isMobile ? 45000 : 30000;
    const interval = setInterval(() => {
      setCurrentBg((prev) => (prev + 1) % backgroundImages.length);
    }, intervalTime);
    return () => clearInterval(interval);
  }, [isMobile, isClient]);

  const handleGoToDashboard = useCallback(() => {
    onProceed();
  }, [onProceed]);

  // PDF Export Function - Optimized for full A4 space usage
  const exportHowToUseToPDF = useCallback(async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      // A4 dimensions in mm and pixels
      const A4_WIDTH_MM = 210;
      const A4_HEIGHT_MM = 297;
      const A4_WIDTH_PX = 794; // 210mm at 96 DPI
      const A4_HEIGHT_PX = 1123; // 297mm at 96 DPI

      // Create optimized HTML structure using full A4 space
      const pdfHTML = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
              * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
              }
              body {
                font-family: 'Inter', Arial, sans-serif;
                background: white;
                color: #1f2937;
                line-height: 1.5;
                width: ${A4_WIDTH_PX}px;
                min-height: ${A4_HEIGHT_PX}px;
                padding: 25px 30px;
                margin: 0;
              }
              .pdf-container {
                width: 100%;
                height: 100%;
                background: white;
                display: flex;
                flex-direction: column;
              }
              .pdf-header {
                text-align: center;
                margin-bottom: 25px;
                border-bottom: 3px solid #2563eb;
                padding-bottom: 20px;
                flex-shrink: 0;
              }
              .pdf-title-container {
                display: flex;
                align-items: center;
                justify-content: center;
                margin-bottom: 15px;
                gap: 20px;
              }
              .pdf-icon {
                width: 70px;
                height: 70px;
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: #2563eb;
                flex-shrink: 0;
              }
              .pdf-icon img {
                width: 100%;
                height: 100%;
                object-fit: contain;
                border-radius: 12px;
              }
              .pdf-title {
                font-size: 28px;
                font-weight: 700;
                color: #1f2937;
                margin: 0;
                line-height: 1.2;
              }
              .pdf-subtitle {
                font-size: 16px;
                color: #6b7280;
                margin: 0;
              }
              .pdf-content {
                flex: 1;
                display: flex;
                flex-direction: column;
              }
              .pdf-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
                margin-bottom: 25px;
                flex: 1;
              }
              .pdf-step {
                border-left: 4px solid;
                padding-left: 20px;
                background: #f8fafc;
                padding: 20px;
                border-radius: 10px;
                border: 1px solid #e5e7eb;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                min-height: 220px;
              }
              .step-1 { border-left-color: #2563eb; }
              .step-2 { border-left-color: #059669; }
              .step-3 { border-left-color: #1d4ed8; }
              .step-4 { border-left-color: #7c3aed; }
              .pdf-step h3 {
                font-size: 18px;
                font-weight: 600;
                color: #1f2937;
                margin: 0 0 15px 0;
                line-height: 1.3;
              }
              .pdf-step ul {
                list-style: none;
                padding: 0;
                flex: 1;
              }
              .pdf-step li {
                margin: 10px 0;
                padding-left: 0;
                color: #4b5563;
                font-size: 14px;
                line-height: 1.5;
              }
              .pdf-step li:before {
                content: "•";
                color: inherit;
                font-weight: bold;
                display: inline-block;
                width: 1em;
                margin-left: -1em;
              }
              .pdf-tip {
                background: #dbeafe;
                border: 2px solid #93c5fd;
                padding: 20px;
                border-radius: 10px;
                margin: 20px 0;
                flex-shrink: 0;
              }
              .pdf-tip-content {
                display: flex;
                align-items: flex-start;
                gap: 15px;
              }
              .tip-icon {
                font-size: 22px;
                flex-shrink: 0;
                margin-top: 2px;
              }
              .pdf-tip strong {
                color: #1f2937;
                font-size: 16px;
                display: block;
                margin-bottom: 8px;
              }
              .pdf-tip p {
                color: #4b5563;
                margin: 0;
                font-size: 14px;
                line-height: 1.5;
              }
              .pdf-footer {
                text-align: center;
                color: #6b7280;
                font-size: 11px;
                padding-top: 15px;
                border-top: 1px solid #e5e7eb;
                margin-top: 15px;
                flex-shrink: 0;
              }
              @media print {
                body {
                  padding: 0;
                  margin: 0;
                  width: 210mm;
                  height: 297mm;
                }
              }
            </style>
          </head>
          <body>
            <div class="pdf-container">
              <div class="pdf-header">
                <div class="pdf-title-container">
                  <div class="pdf-icon">
                    <img src="/images/L1.png" alt="ScanRice Logo">
                  </div>
                  <h1 class="pdf-title">How to Use the ScanRice System</h1>
                </div>
                <p class="pdf-subtitle">Municipal Agriculture Office • Tagudin, Ilocos Sur</p>
              </div>
              <div class="pdf-content">
                <div class="pdf-grid">
                  <div class="pdf-step step-1">
                    <div>
                      <h3>1. Navigate the Dashboard</h3>
                      <ul>
                        <li>Access the main dashboard to view system statistics and recent activities</li>
                        <li>Use the sidebar navigation to access different modules (Disease Database, Solutions, Planting Guides)</li>
                        <li>Check the notification center for urgent farmer reports or system alerts</li>
                        <li>Monitor real-time updates and farmer submissions</li>
                      </ul>
                    </div>
                  </div>
                  <div class="pdf-step step-2">
                    <div>
                      <h3>2. Manage Rice Diseases</h3>
                      <ul>
                        <li>Add new disease cases to the database with images and farmer details</li>
                        <li>Review AI-generated disease diagnoses from farmer submissions</li>
                        <li>Update disease information with latest research and treatment protocols</li>
                        <li>Maintain comprehensive records of disease outbreaks and patterns</li>
                      </ul>
                    </div>
                  </div>
                  <div class="pdf-step step-3">
                    <div>
                      <h3>3. Deploy Solutions</h3>
                      <ul>
                        <li>Assign appropriate treatments based on disease diagnosis</li>
                        <li>Send solution recommendations directly to farmers via the mobile app</li>
                        <li>Track solution effectiveness through follow-up reports using feedback</li>
                        <li>Monitor treatment progress and adjust recommendations as needed</li>
                      </ul>
                    </div>
                  </div>
                  <div class="pdf-step step-4">
                    <div>
                      <h3>4. Communicate with Farmers</h3>
                      <ul>
                        <li>Send announcements and farming advisories through the broadcast system</li>
                        <li>Respond to farmer inquiries and support requests promptly</li>
                        <li>Share planting guides and best practices for hybrid rice cultivation</li>
                        <li>Coordinate with local agricultural extension workers for field support</li>
                      </ul>
                    </div>
                  </div>
                </div>
                <div class="pdf-tip">
                  <div class="pdf-tip-content">
                    <div class="tip-icon">💡</div>
                    <div>
                      <strong>Expert Recommendation:</strong>
                      <p>Always verify AI diagnoses with field observations before deploying solutions. The system is designed to assist, not replace, your agricultural expertise. Regular field visits and farmer consultations are essential for accurate disease management and building trust with the agricultural community.</p>
                    </div>
                  </div>
                </div>
                <div class="pdf-footer">
                  <p>Generated on ${new Date().toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}</p>
                  <p>Tagudin Hybrid ScanRice System • Municipal Agriculture Office, Tagudin, Ilocos Sur</p>
                  <p>Official Agricultural Support System - For Authorized Personnel Only</p>
                </div>
              </div>
            </div>
          </body>
        </html>
      `;

      // Create a temporary iframe with exact A4 dimensions
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.left = '-9999px';
      iframe.style.top = '0';
      iframe.style.width = A4_WIDTH_PX + 'px';
      iframe.style.height = A4_HEIGHT_PX + 'px';
      iframe.style.border = 'none';
      iframe.style.overflow = 'hidden';
      document.body.appendChild(iframe);

      // Write the HTML content to the iframe
      iframe.contentDocument?.open();
      iframe.contentDocument?.write(pdfHTML);
      iframe.contentDocument?.close();

      // Wait for iframe to load completely
      await new Promise(resolve => {
        iframe.onload = resolve;
        setTimeout(resolve, 1500);
      });

      // Generate canvas with exact A4 dimensions
      const canvas = await html2canvas(iframe.contentDocument?.body || iframe, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
        scrollX: 0,
        scrollY: 0,
        windowWidth: A4_WIDTH_PX,
        windowHeight: A4_HEIGHT_PX
      });

      // Remove the iframe
      document.body.removeChild(iframe);

      // Create PDF with proper A4 dimensions in mm
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      pdf.addImage(imgData, 'JPEG', 0, 0, A4_WIDTH_MM, A4_HEIGHT_MM);
      pdf.save('ScanRice-How-To-Use-Guide.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
      // Fallback: Create a simple text PDF if image generation fails
      try {
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4'
        });
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(18);
        pdf.text('ScanRice System - How to Use Guide', 20, 25);
        pdf.setFontSize(12);
        pdf.text('Municipal Agriculture Office • Tagudin, Ilocos Sur', 20, 35);
        pdf.text('Generated on: ' + new Date().toLocaleDateString(), 20, 45);
        let yPosition = 65;
        const steps = [
          '1. NAVIGATE THE DASHBOARD',
          '• Access the main dashboard to view system statistics',
          '• Use sidebar navigation for different modules',
          '• Check notification center for urgent reports',
          '',
          '2. MANAGE RICE DISEASES', 
          '• Add new disease cases with images and details',
          '• Review AI-generated disease diagnoses',
          '• Update disease information with latest research',
          '',
          '3. DEPLOY SOLUTIONS',
          '• Assign treatments based on disease diagnosis',
          '• Send recommendations via mobile app',
          '• Track solution effectiveness through feedback',
          '',
          '4. COMMUNICATE WITH FARMERS',
          '• Send announcements and advisories',
          '• Respond to farmer inquiries promptly',
          '• Share planting guides and best practices'
        ];
        pdf.setFontSize(11);
        steps.forEach(step => {
          if (yPosition > 270) {
            pdf.addPage();
            yPosition = 20;
          }
          if (step.includes('NAVIGATE') || step.includes('MANAGE') || step.includes('DEPLOY') || step.includes('COMMUNICATE')) {
            pdf.setFont('helvetica', 'bold');
            pdf.setTextColor(0, 0, 128);
          } else {
            pdf.setFont('helvetica', 'normal');
            pdf.setTextColor(0, 0, 0);
          }
          pdf.text(step, 25, yPosition);
          yPosition += 6;
        });
        pdf.setFontSize(9);
        pdf.setTextColor(100, 100, 100);
        pdf.text('Tagudin Hybrid ScanRice System - Official Agricultural Support System', 105, 285, { align: 'center' });
        pdf.save('ScanRice-How-To-Use-Guide.pdf');
      } catch (fallbackError) {
        console.error('Fallback PDF also failed:', fallbackError);
        alert('Failed to generate PDF. Please try again later.');
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  }, [isGeneratingPdf]);

  const userName = user?.displayName || user?.email?.split('@')[0] || 'User';
  const currentYear = new Date().getFullYear();
  const isCurrentBgLoaded = loadedImages.has(currentBg);
  const currentBgImage = isCurrentBgLoaded ? backgroundImages[currentBg] : null;
  const backgroundImageStyle = isClient 
    ? (currentBgImage ? `url(${currentBgImage})` : fallbackBackground)
    : fallbackBackground;

  return (
    <div 
      className="min-h-screen flex flex-col bg-cover bg-center bg-no-repeat bg-fixed transition-all duration-1000 ease-in-out"
      style={{
        backgroundImage: backgroundImageStyle,
      }}
    >
      {/* Gradient overlay for better text contrast */}
      <div className="absolute inset-0 bg-gradient-to-br from-background/95 via-background/85 to-background/90 backdrop-blur-[1px] z-0"></div>
      {/* Content */}
      <div className="relative z-10 flex flex-col flex-1">
        {/* Header */}
        <header className="bg-card/90 border-b border-border/60 sticky top-0 z-50 backdrop-blur-lg shadow-sm">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8">
            <div className="flex items-center justify-between h-14 sm:h-16 md:h-20">
              {/* Logo and Brand */}
              <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4">
                <div className="flex items-center space-x-2 sm:space-x-3">
                  {/* Municipal Logo */}
                  <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-white/5 rounded-lg sm:rounded-xl flex items-center justify-center shadow-sm border border-primary sm:border-2 overflow-hidden">
                    <img 
                      src="/images/bg1.jpg" 
                      alt="AgricultureLogo"
                      className="w-full h-full object-contain p-0.5 sm:p-1"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const fallback = target.nextSibling as HTMLElement;
                        if (fallback) fallback.style.display = 'flex';
                      }}
                    />
                    {/* Fallback logo */}
                    <div className="hidden w-full h-full bg-primary rounded-lg sm:rounded-xl items-center justify-center">
                      <span className="text-primary-foreground font-bold text-sm sm:text-lg md:text-xl">T</span>
                    </div>
                  </div>
                  {/* System Logo */}
                  <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-white rounded-lg sm:rounded-xl flex items-center justify-center shadow-sm transition-transform hover:scale-105 overflow-hidden">
                    <img 
                      src="/images/L1.png" 
                      alt="ScanRice System Logo"
                      className="w-full h-full object-contain p-0.5 sm:p-1"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const fallback = target.nextSibling as HTMLElement;
                        if (fallback) fallback.style.display = 'flex';
                      }}
                    />
                    {/* Fallback logo */}
                    <div className="hidden w-full h-full bg-primary rounded-lg sm:rounded-xl items-center justify-center">
                      <span className="text-primary-foreground font-bold text-sm sm:text-lg md:text-xl">SR</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <h1 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold text-foreground leading-tight truncate">
                    Tagudin Hybrid ScanRice
                  </h1>
                  <p className="text-muted-foreground text-xs sm:text-sm hidden xs:block truncate">
                    Municipal Agriculture Office
                  </p>
                </div>
              </div>
              {/* User Info */}
              <div className="text-right min-w-0 flex-shrink-0">
                <p className="text-xs sm:text-sm font-medium text-foreground truncate max-w-[80px] xs:max-w-[100px] sm:max-w-[120px] md:max-w-none">
                  Welcome, {userName}
                </p>
                <p className="text-xs text-muted-foreground hidden sm:block">
                  Authorized Personnel
                </p>
              </div>
            </div>
          </div>
        </header>
        {/* Main Content */}
        <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-6 md:py-8 lg:py-12">
          {/* Welcome Section with Municipal Branding */}
          <section className="bg-card/90 rounded-xl sm:rounded-2xl shadow-sm border border-border/50 p-4 sm:p-6 lg:p-8 xl:p-10 mb-6 sm:mb-8 md:mb-10 lg:mb-12 backdrop-blur-sm">
            <div className="max-w-4xl mx-auto">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-4 sm:gap-6 md:gap-8 mb-4 sm:mb-6 md:mb-8">
                {/* Municipal Logo Large */}
                <div className="flex-shrink-0">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-32 lg:h-32 bg-white rounded-xl sm:rounded-2xl flex items-center justify-center shadow-md border-2 sm:border-4 border-primary overflow-hidden">
                    <img 
                      src="/images/tagudin-logo.jpg" 
                      alt="Municipality of Tagudin, Ilocos Sur Logo"
                      className="w-full h-full object-contain p-1 sm:p-2"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const fallback = target.nextSibling as HTMLElement;
                        if (fallback) fallback.style.display = 'flex';
                      }}
                    />
                    {/* Fallback logo */}
                    <div className="hidden w-full h-full bg-primary rounded-xl sm:rounded-2xl items-center justify-center">
                      <span className="text-primary-foreground font-bold text-xl sm:text-2xl md:text-3xl lg:text-4xl">T</span>
                    </div>
                  </div>
                </div>
                {/* Welcome Text */}
                <div className="text-center md:text-left flex-1">
                  <div className="mb-3 sm:mb-4 md:mb-6">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto md:mx-0 mb-3 sm:mb-4 md:mb-6 transition-transform hover:scale-110">
                      <svg 
                        className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-primary" 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={2} 
                          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" 
                        />
                      </svg>
                    </div>
                  </div>
                  <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-3 sm:mb-4 md:mb-6 leading-tight">
                    Welcome to Tagudin Hybrid ScanRice 
                  </h2>
                  <p className="text-muted-foreground text-sm sm:text-base md:text-lg lg:text-xl mb-4 sm:mb-6 md:mb-8 leading-relaxed">
                    You have successfully authenticated into the official hybrid rice disease management system 
                    of <strong>Municipality of Tagudin, Ilocos Sur</strong>. Manage disease databases, planting guides, and 
                    provide AI-powered solutions to local farmers.
                  </p>
                </div>
              </div>
              {/* Security Notice Banner */}
              <div className="bg-primary/10 border border-primary/20 rounded-lg sm:rounded-xl p-3 sm:p-4 md:p-6 max-w-2xl mx-auto">
                <div className="flex items-start space-x-2 sm:space-x-3">
                  <svg 
                    className="w-4 h-4 sm:w-5 sm:h-5 text-primary mt-0.5 flex-shrink-0" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" 
                    />
                  </svg>
                  <p className="text-primary text-xs sm:text-sm font-medium text-left">
                    🔒 Official Municipal Agriculture System: All farmer interactions, disease reports, 
                    and solution deployments are monitored for quality assurance and continuous improvement.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Main Action Cards - Side by Side */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 mb-6 sm:mb-8 md:mb-10 lg:mb-14">
            {/* How to Use Card */}
            <div className="bg-card/90 rounded-xl sm:rounded-2xl shadow-sm border border-border/50 p-4 sm:p-6 lg:p-8 text-center hover:shadow-lg transition-all duration-300 hover:border-primary/30 backdrop-blur-sm">
              <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-primary/10 rounded-lg sm:rounded-xl flex items-center justify-center mx-auto mb-4 sm:mb-6 transition-transform hover:scale-110">
                <svg 
                  className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-primary" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl md:text-2xl font-semibold text-foreground mb-2 sm:mb-3 md:mb-4">
                How to Use the System
              </h3>
              <p className="text-muted-foreground mb-4 sm:mb-6 md:mb-8 text-xs sm:text-sm md:text-base leading-relaxed">
                Learn how to navigate the dashboard, manage rice diseases, deploy solutions, and communicate with farmers effectively.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => openModal('how-to-use')}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-2 sm:py-3 px-4 sm:px-6 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 text-sm sm:text-base"
                >
                  View Guide
                </button>
                <button
                  onClick={exportHowToUseToPDF}
                  disabled={isGeneratingPdf}
                  className="flex items-center justify-center bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium py-2 sm:py-3 px-4 sm:px-6 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 text-sm sm:text-base"
                >
                  {isGeneratingPdf ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Generating...
                    </>
                  ) : (
                    <>
                      <svg 
                        className="w-4 h-4 sm:w-5 sm:h-5 mr-2" 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={2} 
                          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
                        />
                      </svg>
                      Save as PDF
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Dashboard Access Card */}
            <div className="bg-card/90 rounded-xl sm:rounded-2xl shadow-sm border border-border/50 p-4 sm:p-6 lg:p-8 text-center hover:shadow-lg transition-all duration-300 hover:border-primary/30 backdrop-blur-sm">
              <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 lg:w-20 lg:h-20 bg-primary/10 rounded-lg sm:rounded-xl flex items-center justify-center mx-auto mb-4 sm:mb-6 transition-transform hover:scale-110">
                <svg 
                  className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-10 lg:h-10 text-primary" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" 
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl md:text-2xl font-semibold text-foreground mb-2 sm:mb-3 md:mb-4">
                Disease Management Dashboard
              </h3>
              <p className="text-muted-foreground mb-4 sm:mb-6 md:mb-8 text-xs sm:text-sm md:text-base leading-relaxed">
                Access and manage hybrid rice disease databases, AI training datasets, farmer announcements, 
                and solution deployments for Blast, Bacterial Blight, and Brown Spot diseases.
              </p>
              <button
                onClick={handleGoToDashboard}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-2 sm:py-3 md:py-4 px-4 sm:px-6 rounded-lg sm:rounded-xl transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 text-sm sm:text-base"
              >
                Access ScanRice Dashboard
              </button>
            </div>
          </section>

          {/* System Modules Icon Grid */}
          <section className="bg-card/90 rounded-xl sm:rounded-2xl shadow-sm border border-border/50 p-6 sm:p-8 mb-6 sm:mb-8 md:mb-10 lg:mb-12 backdrop-blur-sm">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
                System Modules
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
                Click on any module icon to explore detailed features and capabilities
              </p>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4 sm:gap-6">
              {systemModules.map((module) => (
                <button
                  key={module.id}
                  onClick={() => openModal(module.id)}
                  className="flex flex-col items-center p-4 rounded-xl bg-background/50 hover:bg-background/80 border border-border/50 hover:border-primary/30 transition-all duration-200 hover:scale-105 group"
                >
                  <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-3 ${module.color} group-hover:shadow-lg transition-shadow`}>
                    {module.icon}
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-foreground text-center leading-tight">
                    {module.title}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </main>

        {/* Footer with Municipal Branding */}
        <footer className="bg-muted/90 border-t border-border/60 mt-auto backdrop-blur-lg">
          <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-6 md:py-8">
            <div className="text-center">
              <div className="mb-3 sm:mb-4 md:mb-6">
                <div className="flex flex-col sm:flex-row items-center justify-center space-y-2 sm:space-y-0 sm:space-x-4 mb-2 sm:mb-3">
                  {/* Municipal Logo in Footer */}
                  <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-white rounded-md sm:rounded-lg flex items-center justify-center shadow-sm border border-primary overflow-hidden">
                    <img 
                      src="/images/bg1.jpg" 
                      alt="Agriculture Logo"
                      className="w-full h-full object-contain p-0.5 sm:p-1"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const fallback = target.nextSibling as HTMLElement;
                        if (fallback) fallback.style.display = 'flex';
                      }}
                    />
                    <div className="hidden w-full h-full bg-primary rounded-md sm:rounded-lg items-center justify-center">
                      <span className="text-primary-foreground font-bold text-xs sm:text-sm">T</span>
                    </div>
                  </div>
                  {/* System Logo in Footer */}
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 bg-white rounded-md sm:rounded-lg flex items-center justify-center transition-colors overflow-hidden">
                      <img 
                        src="/images/L1.png" 
                        alt="ScanRice System Logo"
                        className="w-full h-full object-contain p-0.5 sm:p-1"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          const fallback = target.nextSibling as HTMLElement;
                          if (fallback) fallback.style.display = 'flex';
                        }}
                      />
                      {/* Fallback logo */}
                      <div className="hidden w-full h-full bg-primary rounded-md sm:rounded-lg items-center justify-center">
                        <span className="text-primary-foreground font-bold text-xs sm:text-sm md:text-base">SR</span>
                      </div>
                    </div>
                    <span className="text-foreground font-medium text-sm sm:text-base md:text-lg lg:text-xl">Tagudin Hybrid ScanRice System</span>
                  </div>
                </div>
                <p className="text-muted-foreground text-xs sm:text-sm md:text-base">
                  Municipal Agriculture Office • Municipality of Tagudin, Ilocos Sur
                </p>
                <p className="text-muted-foreground text-xs mt-1 hidden sm:block">
                  Hybrid Rice Disease Management & AI-Powered Farmer Support System
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                © {currentYear} Municipality of Tagudin, Ilocos Sur | Official Agricultural Support System
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Render Modals */}
      {systemModules.map((module) => (
        <Modal
          key={module.id}
          isOpen={activeModal === module.id}
          onClose={closeModal}
          title={module.title}
        >
          {module.content}
        </Modal>
      ))}

      {/* How to Use Modal */}
      <Modal
        isOpen={activeModal === 'how-to-use'}
        onClose={closeModal}
        title="How to Use the ScanRice System"
      >
        {howToUseContent}
      </Modal>
    </div>
  );
};

export default PostLoginLanding;