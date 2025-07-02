import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Header from "@/components/Header"
import VoiceSigns from "@/components/VoiceSigns"
import FareCalculator from "@/components/FareCalculator"
import DisplayMessage from "@/components/DisplayMessage"
import CommunityFares from "@/components/CommunityFares"
import { Calculator, MessageSquare, Mic, Users } from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <Tabs defaultValue="voice-signs" className="w-full max-w-5xl mx-auto">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 mb-4">
            <TabsTrigger value="voice-signs"><Mic className="w-4 h-4 mr-2" />Voice</TabsTrigger>
            <TabsTrigger value="fare-calculator"><Calculator className="w-4 h-4 mr-2" />Fare</TabsTrigger>
            <TabsTrigger value="display-message"><MessageSquare className="w-4 h-4 mr-2" />Message</TabsTrigger>
            <TabsTrigger value="community-fares"><Users className="w-4 h-4 mr-2" />Community</TabsTrigger>
          </TabsList>

          <TabsContent value="voice-signs">
            <Card className="bg-card">
              <CardHeader>
                <CardTitle className="text-purple-400 flex items-center"><Mic className="w-6 h-6 mr-2" />Voice Signs & Recordings</CardTitle>
                <CardDescription>Play pre-recorded phrases or manage your own voice recordings.</CardDescription>
              </CardHeader>
              <CardContent>
                <VoiceSigns />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="fare-calculator">
            <Card className="bg-card">
              <CardHeader>
                <CardTitle className="text-purple-400 flex items-center"><Calculator className="w-6 h-6 mr-2" />Fare Calculator</CardTitle>
                <CardDescription>Calculate total fare and change owed.</CardDescription>
              </CardHeader>
              <CardContent>
                <FareCalculator />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="display-message">
            <Card className="bg-card">
              <CardHeader>
                <CardTitle className="text-purple-400 flex items-center"><MessageSquare className="w-6 h-6 mr-2" />Display Message</CardTitle>
                <CardDescription>Show a large, high-contrast message to your passenger.</CardDescription>
              </CardHeader>
              <CardContent>
                <DisplayMessage />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="community-fares">
            <Card className="bg-card">
              <CardHeader>
                <CardTitle className="text-purple-400 flex items-center"><Users className="w-6 h-6 mr-2" />Community Fares</CardTitle>
                <CardDescription>Browse and submit taxi fares sourced from the community.</CardDescription>
              </CardHeader>
              <CardContent>
                <CommunityFares />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
