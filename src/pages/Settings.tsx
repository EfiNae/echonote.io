
import { useToast } from "@/components/ui/use-toast";
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sliders, User, Bell, Key, HelpCircle } from 'lucide-react';

const Settings = () => {
  const { toast } = useToast();

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return null;

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('user_type, first_name, last_name')
        .eq('id', session.user.id)
        .maybeSingle();

      if (error) throw error;
      return profile;
    },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Settings</h1>
        
        <div className="bg-white shadow rounded-lg divide-y divide-gray-200">
          <div className="p-6">
            <div className="flex items-center">
              <User className="h-6 w-6 text-gray-400 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900">Account</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Manage your account settings and preferences
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center">
              <Bell className="h-6 w-6 text-gray-400 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900">Notifications</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Choose what notifications you receive
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center">
              <Key className="h-6 w-6 text-gray-400 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900">Security</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Update your security preferences
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center">
              <Sliders className="h-6 w-6 text-gray-400 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900">Preferences</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Set your usage preferences and customize your experience
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center">
              <HelpCircle className="h-6 w-6 text-gray-400 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900">Help & Support</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Get help with your account
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
