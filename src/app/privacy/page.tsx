
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Shield } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><Shield className="w-6 h-6 mr-2" />Privacy Policy</CardTitle>
            </CardHeader>
            <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-4">
              <h2 className="text-xl font-semibold">Introduction</h2>
              <p>
                Welcome to TaxiWav... We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our application.
              </p>

              <h2 className="text-xl font-semibold">Information We Collect</h2>
              <p>We may collect information about you in a variety of ways. The information we may collect via the Application includes:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Personal Data:</strong> This app does not require user accounts. If you contact us via email for support or data deletion requests, we may collect your name and email address to communicate with you.
                </li>
                <li>
                  <strong>Geolocation Information:</strong> We may request access or permission to and track location-based information from your mobile device, either continuously or while you are using the Application, to provide location-based services like the Rank Finder and Route Planner. You can change our access or permissions in your device’s settings.
                </li>
                 <li>
                  <strong>Voice Data:</strong> When you use the custom voice recording feature, we store your audio recordings locally on your device using IndexedDB. These are not transmitted to our servers or shared with any third parties.
                </li>
                <li>
                  <strong>Community Submissions:</strong> Information you provide to the community, such as taxi rank locations, routes, and fare prices, is stored in our database. This data is associated with the location you provide but is not linked to any personal user account. This data is intended to be public to other users of the app.
                </li>
                <li>
                  <strong>Device and Usage Data:</strong> We may automatically collect information about your device and how you use the Application, such as your device type, operating system, browser type, and interactions with our features. This data is used to improve application performance and user experience.
                */
                </li>
              </ul>

              <h2 className="text-xl font-semibold">How We Use Your Information</h2>
              <p>
                Having accurate information about you permits us to provide you with a smooth, efficient, and customized experience. Specifically, we may use information collected about you via the Application to:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Provide and manage location-based features.</li>
                <li>Provide AI-powered features like the Route Planner and Community Bot.</li>
                <li>Improve the accuracy of our community-driven map and fare data.</li>
                <li>Anonymously analyze data and usage to improve the Application.</li>
                <li>Send you notifications about fare updates for routes you subscribe to, if you opt-in.</li>
              </ul>

              <h2 className="text-xl font-semibold">Data Deletion Request</h2>
              <p>
                You can request the deletion of your user data. Please note that since the app does not have user accounts, data deletion requests apply to publicly submitted content you may have contributed (such as community fares or chat messages). To request data deletion, please email us at <a href="mailto:privacy@taxiwav.co.za" className="text-primary hover:underline">privacy@taxiwav.co.za</a> with specific details of the content you would like removed. Local data (like custom voice recordings) can be deleted directly within the app by you.
              </p>

              <h2 className="text-xl font-semibold">Data Security</h2>
              <p>
                We use administrative, technical, and physical security measures to help protect your personal information. While we have taken reasonable steps to secure the personal information you provide to us, please be aware that despite our efforts, no security measures are perfect or impenetrable, and no method of data transmission can be guaranteed against any interception or other type of misuse.
              </p>

              <h2 className="text-xl font-semibold">Contact Us</h2>
              <p>
                If you have questions or comments about this Privacy Policy, please contact us at: info@taxiwav.co.za
              </p>

            </CardContent>
          </Card>
        </div>
      </main>
      <div className="flex-shrink-0 w-full h-[50px] bg-muted flex items-center justify-center text-muted-foreground text-sm border-t">
          Ad Banner
      </div>
    </div>
  );
}
