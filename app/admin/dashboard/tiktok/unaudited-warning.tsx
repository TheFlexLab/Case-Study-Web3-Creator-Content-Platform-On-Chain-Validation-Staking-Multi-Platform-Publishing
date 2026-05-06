"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AlertTriangle, Lock, Users, Clock } from "lucide-react";

export default function UnauditedWarning() {
  return (
    <Alert className="bg-gray-200 text-yellow-700">
      <AlertTriangle className="h-4 w-4 text-yellow-700" />
      <AlertTitle className="text-yellow-700">
        Unaudited TikTok App - Limited Functionality
      </AlertTitle>
      <AlertDescription className="text-yellow-700 space-y-3">
        <p>
          Your TikTok app is currently unaudited, which means the following
          restrictions apply:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          <div className="flex items-center space-x-2">
            <Lock className="w-4 h-4" />
            <div>
              <Badge variant="outline" className="text-xs mb-1 text-black">
                Privacy Restriction
              </Badge>
              <p className="text-xs">Videos post as private (SELF_ONLY)</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4" />
            <div>
              <Badge variant="outline" className="text-xs mb-1 text-black">
                User Limit
              </Badge>
              <p className="text-xs">Max 5 users per 24 hours</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4" />
            <div>
              <Badge variant="outline" className="text-xs mb-1 text-black">
                Account Requirement
              </Badge>
              <p className="text-xs">Target account must be private</p>
            </div>
          </div>
        </div>

        <Card className="mt-3 p-3 rounded-md">
          <p className="text-sm font-medium text-text-primary ">
            To remove these restrictions:
          </p>
          <ol className="text-xs text-yellow-700 mt-1 list-decimal list-inside space-y-1">
            <li>Submit your app for TikTok audit approval</li>
            <li>Ensure compliance with TikTok&apos;s content guidelines</li>
            <li>Implement all required UX elements</li>
          </ol>
        </Card>
      </AlertDescription>
    </Alert>
  );
}
