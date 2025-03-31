
import { useToast } from "@/hooks/use-toast";
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sliders, User, Bell, Key, HelpCircle, Moon } from 'lucide-react';
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useTheme } from "@/contexts/ThemeContext";

const Settings = () => {
  const { toast } = useToast();
  const { theme } = useTheme();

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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-8">Settings</h1>
        
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg divide-y divide-gray-200 dark:divide-gray-700">
          <div className="p-6">
            <div className="flex items-center">
              <User className="h-6 w-6 text-gray-400 dark:text-gray-500 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Account</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Manage your account settings and preferences
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Moon className="h-6 w-6 text-gray-400 dark:text-gray-500 mr-3" />
                <div>
                  <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Appearance</h2>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Choose between light and dark mode
                  </p>
                </div>
              </div>
              <ThemeToggle />
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center">
              <Bell className="h-6 w-6 text-gray-400 dark:text-gray-500 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Notifications</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Choose what notifications you receive
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center">
              <Key className="h-6 w-6 text-gray-400 dark:text-gray-500 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Security</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Update your security preferences
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center">
              <Sliders className="h-6 w-6 text-gray-400 dark:text-gray-500 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Preferences</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Set your usage preferences and customize your experience
                </p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex items-center">
              <HelpCircle className="h-6 w-6 text-gray-400 dark:text-gray-500 mr-3" />
              <div>
                <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Help & Support</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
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
