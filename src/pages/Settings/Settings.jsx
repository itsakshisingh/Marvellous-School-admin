import { Settings as SettingsIcon, User, Bell, Shield, Palette } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import './Settings.css';

export default function Settings() {
  return (
    <div className="settings-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-description">Manage your application settings</p>
        </div>
      </div>

      <div className="settings-grid">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Profile Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="setting-label">Name</label>
              <Input placeholder="Your name" defaultValue="Admin User" />
            </div>
            <div>
              <label className="setting-label">Email</label>
              <Input type="email" placeholder="your@email.com" defaultValue="admin@example.com" />
            </div>
            <Button className="btn-primary">Save Changes</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notification Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="setting-toggle">
              <div>
                <div className="font-medium">Email Notifications</div>
                <div className="text-sm text-gray-500">Receive email about new exams</div>
              </div>
              <input type="checkbox" className="toggle" defaultChecked />
            </div>
            <div className="setting-toggle">
              <div>
                <div className="font-medium">Push Notifications</div>
                <div className="text-sm text-gray-500">Receive push notifications</div>
              </div>
              <input type="checkbox" className="toggle" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="setting-label">Current Password</label>
              <Input type="password" placeholder="••••••••" />
            </div>
            <div>
              <label className="setting-label">New Password</label>
              <Input type="password" placeholder="••••••••" />
            </div>
            <Button className="btn-primary">Update Password</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="setting-toggle">
              <div>
                <div className="font-medium">Dark Mode</div>
                <div className="text-sm text-gray-500">Enable dark theme</div>
              </div>
              <input type="checkbox" className="toggle" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
