import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Send, FileText, Briefcase, Plus, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const { data: stats, isLoading } = useGetDashboardStats({ query: { queryKey: ["dashboardStats"] } });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      </div>
    );
  }

  const hasNoData = stats?.resumeCount === 0 && stats?.jobCount === 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Overview</h1>
        <p className="text-muted-foreground mt-1">Your career search at a glance.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalApplications || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active job pursuits
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Interviews</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.byStatus?.interview || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              In progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Offers</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.byStatus?.offer || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Congratulations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejections</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.byStatus?.rejected || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Keep pushing
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resumes</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-2xl font-bold">{stats?.resumeCount || 0}</div>
            <Link href="/resume">
              <Button variant="outline" size="sm">Manage</Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saved Jobs</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div className="text-2xl font-bold">{stats?.jobCount || 0}</div>
            <Link href="/jobs">
              <Button variant="outline" size="sm">View Jobs</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {hasNoData && (
        <Card className="bg-indigo-50 border-indigo-100 shadow-inner">
          <CardHeader>
            <CardTitle className="text-indigo-900">Get Started</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-indigo-800 text-sm">
              Your workspace is empty. Follow these steps to start applying smarter.
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="bg-white p-4 rounded-lg border border-indigo-100 flex flex-col gap-3">
                <div className="font-medium text-sm text-gray-900 flex items-center gap-2">
                  <span className="bg-indigo-100 text-indigo-700 w-5 h-5 rounded-full flex items-center justify-center text-xs">1</span>
                  Upload Resume
                </div>
                <Link href="/resume" className="w-full mt-auto">
                  <Button variant="outline" className="w-full text-xs">Go to Resumes</Button>
                </Link>
              </div>
              <div className="bg-white p-4 rounded-lg border border-indigo-100 flex flex-col gap-3 opacity-70">
                <div className="font-medium text-sm text-gray-900 flex items-center gap-2">
                  <span className="bg-indigo-100 text-indigo-700 w-5 h-5 rounded-full flex items-center justify-center text-xs">2</span>
                  Add a Job
                </div>
                <Button variant="outline" disabled className="w-full text-xs mt-auto">Go to Jobs</Button>
              </div>
              <div className="bg-white p-4 rounded-lg border border-indigo-100 flex flex-col gap-3 opacity-70">
                <div className="font-medium text-sm text-gray-900 flex items-center gap-2">
                  <span className="bg-indigo-100 text-indigo-700 w-5 h-5 rounded-full flex items-center justify-center text-xs">3</span>
                  Match & Apply
                </div>
                <Button variant="outline" disabled className="w-full text-xs mt-auto">Analyze</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}