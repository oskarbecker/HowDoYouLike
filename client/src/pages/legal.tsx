import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, FileText, Eye, Building, Database, Code, AlertTriangle, Scale } from 'lucide-react';

export default function Legal() {
  const [activeSection, setActiveSection] = useState('terms');

  const legalSections = [
    {
      id: 'terms',
      title: 'Terms of Use',
      icon: <FileText className="w-5 h-5" />,
      content: `
        <h3 class="text-lg font-semibold mb-3">Terms of Use</h3>
        <p class="mb-4">Welcome to HowDoYouLike. By using our platform, you agree to the following terms:</p>
        
        <h4 class="font-semibold mb-2">1. Platform Usage</h4>
        <p class="mb-3">You may use our rating platform to discover, rate, and share opinions about various items, products, and content.</p>
        
        <h4 class="font-semibold mb-2">2. User Conduct</h4>
        <p class="mb-3">Users must provide honest ratings and feedback. Spam, harassment, or malicious content is prohibited.</p>
        
        <h4 class="font-semibold mb-2">3. Content Ownership</h4>
        <p class="mb-3">You retain ownership of your ratings and reviews. By posting content, you grant us a license to display and distribute it on our platform.</p>
        
        <h4 class="font-semibold mb-2">4. Account Responsibility</h4>
        <p class="mb-3">You are responsible for maintaining the security of your account and all activities under your account.</p>
      `
    },
    {
      id: 'privacy',
      title: 'Privacy Policy',
      icon: <Eye className="w-5 h-5" />,
      content: `
        <h3 class="text-lg font-semibold mb-3">Privacy Policy</h3>
        <p class="mb-4">Your privacy is important to us. This policy outlines how we collect, use, and protect your information.</p>
        
        <h4 class="font-semibold mb-2">1. Information We Collect</h4>
        <p class="mb-3">We collect information when you create an account, rate items, and interact with our platform.</p>
        
        <h4 class="font-semibold mb-2">2. How We Use Your Information</h4>
        <p class="mb-3">Your information is used to provide personalized experiences, calculate ratings, and improve our services.</p>
        
        <h4 class="font-semibold mb-2">3. Data Sharing</h4>
        <p class="mb-3">We do not sell your personal information. Anonymous rating data may be used for platform improvements.</p>
        
        <h4 class="font-semibold mb-2">4. Data Security</h4>
        <p class="mb-3">We implement industry-standard security measures to protect your personal information.</p>
        
        <h4 class="font-semibold mb-2">5. Your Rights</h4>
        <p class="mb-3">You have the right to access, update, or delete your personal information at any time.</p>
      `
    },
    {
      id: 'imprint',
      title: 'Imprint',
      icon: <Building className="w-5 h-5" />,
      content: `
        <h3 class="text-lg font-semibold mb-3">Imprint</h3>
        <p class="mb-4">Legal information about the operator of this platform:</p>
        
        <h4 class="font-semibold mb-2">Service Provider</h4>
        <p class="mb-3">HowDoYouLike Platform<br>
        [Company Address]<br>
        [City, Postal Code, Country]</p>
        
        <h4 class="font-semibold mb-2">Contact Information</h4>
        <p class="mb-3">Email: legal@howdoyoulike.com<br>
        Phone: [Contact Number]</p>
        
        <h4 class="font-semibold mb-2">Legal Representative</h4>
        <p class="mb-3">[Name of Legal Representative]<br>
        [Title/Position]</p>
        
        <h4 class="font-semibold mb-2">Commercial Register</h4>
        <p class="mb-3">Registration Court: [Court Name]<br>
        Registration Number: [Number]<br>
        VAT ID: [VAT Number]</p>
      `
    },
    {
      id: 'precontractual',
      title: 'Pre-contractual Information',
      icon: <FileText className="w-5 h-5" />,
      content: `
        <h3 class="text-lg font-semibold mb-3">Pre-contractual Information</h3>
        <p class="mb-4">Information regarding the services provided by HowDoYouLike:</p>
        
        <h4 class="font-semibold mb-2">Service Description</h4>
        <p class="mb-3">We provide a digital platform for rating and discovering items, products, and content through user-generated reviews and ratings.</p>
        
        <h4 class="font-semibold mb-2">Service Availability</h4>
        <p class="mb-3">Our services are available 24/7 via web browser. We strive for 99.9% uptime but cannot guarantee uninterrupted service.</p>
        
        <h4 class="font-semibold mb-2">User Requirements</h4>
        <p class="mb-3">Users need an internet connection and a modern web browser. Account registration is required for rating and personalized features.</p>
        
        <h4 class="font-semibold mb-2">Free Service</h4>
        <p class="mb-3">Our core rating and discovery features are provided free of charge to all users.</p>
      `
    },
    {
      id: 'datasources',
      title: 'License Data Sources',
      icon: <Database className="w-5 h-5" />,
      content: `
        <h3 class="text-lg font-semibold mb-3">License Data Sources</h3>
        <p class="mb-4">Information about the data sources and their licensing used in our platform:</p>
        
        <h4 class="font-semibold mb-2">Wikipedia Content</h4>
        <p class="mb-3">Content from Wikipedia is used under the Creative Commons Attribution-ShareAlike 3.0 Unported License. 
        Wikipedia content is provided by the Wikimedia Foundation.</p>
        
        <h4 class="font-semibold mb-2">Product Database</h4>
        <p class="mb-3">Product information is sourced from UPCitemdb and OpenGTINDB APIs under their respective terms of service.</p>
        
        <h4 class="font-semibold mb-2">User-Generated Content</h4>
        <p class="mb-3">Ratings, reviews, and user profiles are owned by users and licensed to us for platform operation.</p>
        
        <h4 class="font-semibold mb-2">Image Sources</h4>
        <p class="mb-3">Images are sourced from Wikipedia Commons, product databases, and user uploads. All images comply with their respective licensing terms.</p>
      `
    },
    {
      id: 'opensource',
      title: 'Open Source Licenses',
      icon: <Code className="w-5 h-5" />,
      content: `
        <h3 class="text-lg font-semibold mb-3">Open Source Licenses</h3>
        <p class="mb-4">Our platform is built using various open source technologies:</p>
        
        <h4 class="font-semibold mb-2">Frontend Technologies</h4>
        <p class="mb-3">• React (MIT License)<br>
        • TypeScript (Apache License 2.0)<br>
        • Tailwind CSS (MIT License)<br>
        • Radix UI (MIT License)<br>
        • Lucide Icons (ISC License)</p>
        
        <h4 class="font-semibold mb-2">Backend Technologies</h4>
        <p class="mb-3">• Node.js (MIT License)<br>
        • Express.js (MIT License)<br>
        • Drizzle ORM (Apache License 2.0)<br>
        • PostgreSQL (PostgreSQL License)</p>
        
        <h4 class="font-semibold mb-2">Development Tools</h4>
        <p class="mb-3">• Vite (MIT License)<br>
        • ESBuild (MIT License)<br>
        • TanStack Query (MIT License)</p>
        
        <p class="text-sm text-slate-600 mt-4">Full license texts are available in our source code repository.</p>
      `
    },
    {
      id: 'disclaimer',
      title: 'Disclaimer of Liability',
      icon: <AlertTriangle className="w-5 h-5" />,
      content: `
        <h3 class="text-lg font-semibold mb-3">Disclaimer of Liability</h3>
        <p class="mb-4">Please read this disclaimer carefully before using our platform:</p>
        
        <h4 class="font-semibold mb-2">1. Service Availability</h4>
        <p class="mb-3">We provide our services "as is" without warranty. We cannot guarantee uninterrupted or error-free service.</p>
        
        <h4 class="font-semibold mb-2">2. User-Generated Content</h4>
        <p class="mb-3">Ratings and reviews reflect individual user opinions. We are not responsible for the accuracy or reliability of user-generated content.</p>
        
        <h4 class="font-semibold mb-2">3. External Links and Content</h4>
        <p class="mb-3">We are not responsible for the content, accuracy, or availability of external websites linked from our platform.</p>
        
        <h4 class="font-semibold mb-2">4. Data Loss</h4>
        <p class="mb-3">While we implement backup procedures, we cannot guarantee against data loss and recommend users maintain their own records.</p>
        
        <h4 class="font-semibold mb-2">5. Limitation of Liability</h4>
        <p class="mb-3">Our liability is limited to the maximum extent permitted by applicable law.</p>
      `
    },
    {
      id: 'dispute',
      title: 'Dispute Resolution',
      icon: <Scale className="w-5 h-5" />,
      content: `
        <h3 class="text-lg font-semibold mb-3">Dispute Resolution</h3>
        <p class="mb-4">Information about resolving disputes related to our platform:</p>
        
        <h4 class="font-semibold mb-2">1. Contact First</h4>
        <p class="mb-3">For any disputes or concerns, please contact us first at legal@howdoyoulike.com. We aim to resolve issues amicably.</p>
        
        <h4 class="font-semibold mb-2">2. Applicable Law</h4>
        <p class="mb-3">These terms are governed by the laws of [Jurisdiction]. Any disputes will be subject to the jurisdiction of [Court Location].</p>
        
        <h4 class="font-semibold mb-2">3. Alternative Dispute Resolution</h4>
        <p class="mb-3">We encourage mediation or arbitration as cost-effective alternatives to litigation for resolving disputes.</p>
        
        <h4 class="font-semibold mb-2">4. EU Online Dispute Resolution</h4>
        <p class="mb-3">EU consumers may use the European Commission's Online Dispute Resolution platform at: https://ec.europa.eu/consumers/odr/</p>
        
        <h4 class="font-semibold mb-2">5. Consumer Rights</h4>
        <p class="mb-3">Nothing in these terms affects your statutory consumer rights under applicable consumer protection laws.</p>
      `
    }
  ];

  const currentSection = legalSections.find(section => section.id === activeSection);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Shield className="w-8 h-8 text-blue-600" />
            Legal Information
          </h1>
          <p className="text-slate-600">
            Comprehensive legal information and policies for HowDoYouLike platform
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Legal Sections</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-1">
                  {legalSections.map((section) => (
                    <Button
                      key={section.id}
                      variant={activeSection === section.id ? "default" : "ghost"}
                      className="w-full justify-start text-left p-3 h-auto"
                      onClick={() => setActiveSection(section.id)}
                    >
                      <div className="flex items-center gap-3">
                        {section.icon}
                        <span className="text-sm">{section.title}</span>
                      </div>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  {currentSection?.icon}
                  {currentSection?.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div 
                  className="prose prose-slate max-w-none"
                  dangerouslySetInnerHTML={{ __html: currentSection?.content || '' }}
                />
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-slate-500">
          <p>Last updated: {new Date().toLocaleDateString()}</p>
          <p className="mt-2">
            For questions about these legal documents, contact us at{' '}
            <a href="mailto:legal@howdoyoulike.com" className="text-blue-600 hover:underline">
              legal@howdoyoulike.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}