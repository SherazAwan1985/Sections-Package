import React, { useState } from 'react';
import {
  Page,
  Layout,
  Card,
  Stack,
  TextField,
  Select,
  Button,
  FormLayout,
  Checkbox,
  Banner,
  DisplayText,
  TextStyle,
  Badge,
} from '@shopify/polaris';
import { useForm, Controller } from 'react-hook-form';
import { useAuthContext } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

interface SettingsFormData {
  autoUpdate: boolean;
  notifications: boolean;
  theme: string;
}

export const Settings: React.FC = () => {
  const { user, updateSettings } = useAuthContext();
  const [isLoading, setIsLoading] = useState(false);

  const { control, handleSubmit, formState: { isDirty } } = useForm<SettingsFormData>({
    defaultValues: {
      autoUpdate: user?.settings.autoUpdate || false,
      notifications: user?.settings.notifications || true,
      theme: user?.settings.theme || 'light',
    },
  });

  const themeOptions = [
    { label: 'Light', value: 'light' },
    { label: 'Dark', value: 'dark' },
    { label: 'Auto', value: 'auto' },
  ];

  const onSubmit = async (data: SettingsFormData) => {
    try {
      setIsLoading(true);
      await updateSettings(data);
    } catch (error) {
      // Error handling is done in the context
    } finally {
      setIsLoading(false);
    }
  };

  const getSubscriptionBadge = () => {
    if (!user) return null;
    
    const { status } = user.subscription;
    const badgeStatus = status === 'active' ? 'success' : 
                       status === 'trial' ? 'attention' : 'critical';
    
    return <Badge status={badgeStatus}>{status.toUpperCase()}</Badge>;
  };

  const getTrialInfo = () => {
    if (!user || user.subscription.status !== 'trial') return null;
    
    const trialEnd = new Date(user.subscription.trialEndsAt);
    const now = new Date();
    const daysLeft = Math.ceil((trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    return {
      daysLeft: daysLeft > 0 ? daysLeft : 0,
      expired: daysLeft <= 0,
    };
  };

  const trialInfo = getTrialInfo();

  return (
    <Page
      title="Settings"
      subtitle="Manage your SectionPack preferences and account"
    >
      <Layout>
        <Layout.Section secondary>
          <Card sectioned title="Account Information">
            {user && (
              <Stack vertical spacing="loose">
                <Stack vertical spacing="tight">
                  <DisplayText size="small">{user.shopName}</DisplayText>
                  <TextStyle variation="subdued">{user.shopDomain}</TextStyle>
                  <TextStyle variation="subdued">{user.email}</TextStyle>
                </Stack>

                <Stack alignment="center">
                  <TextStyle variation="subdued">Plan:</TextStyle>
                  <Badge>{user.plan.toUpperCase()}</Badge>
                </Stack>

                <Stack alignment="center">
                  <TextStyle variation="subdued">Subscription:</TextStyle>
                  {getSubscriptionBadge()}
                </Stack>

                {trialInfo && (
                  <Banner status={trialInfo.expired ? 'critical' : 'attention'}>
                    <p>
                      {trialInfo.expired 
                        ? 'Your free trial has expired. Please upgrade to continue using SectionPack.'
                        : `${trialInfo.daysLeft} days remaining in your free trial.`
                      }
                    </p>
                  </Banner>
                )}

                <Stack vertical spacing="tight">
                  <TextStyle variation="subdued">
                    Installed: {formatDistanceToNow(new Date(user.installedAt))} ago
                  </TextStyle>
                  <TextStyle variation="subdued">
                    Last active: {formatDistanceToNow(new Date(user.lastActiveAt))} ago
                  </TextStyle>
                </Stack>

                <Button primary fullWidth>
                  {user.subscription.status === 'trial' ? 'Upgrade Plan' : 'Manage Subscription'}
                </Button>
              </Stack>
            )}
          </Card>

          <Card sectioned title="App Information">
            <Stack vertical spacing="loose">
              <Stack vertical spacing="tight">
                <DisplayText size="small">SectionPack v1.0.0</DisplayText>
                <TextStyle variation="subdued">
                  Create and manage reusable Shopify theme sections
                </TextStyle>
              </Stack>

              <Stack vertical spacing="tight">
                <Button plain url="https://docs.sectionpack.com" external>
                  Documentation
                </Button>
                <Button plain url="https://support.sectionpack.com" external>
                  Support Center
                </Button>
                <Button plain url="https://community.sectionpack.com" external>
                  Community Forum
                </Button>
              </Stack>
            </Stack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card
            title="Preferences"
            sectioned
            actions={[
              {
                content: 'Save Changes',
                onAction: handleSubmit(onSubmit),
                disabled: !isDirty || isLoading,
                loading: isLoading,
              },
            ]}
          >
            <FormLayout>
              <Controller
                name="autoUpdate"
                control={control}
                render={({ field: { value, onChange } }) => (
                  <Checkbox
                    label="Auto-update sections"
                    checked={value}
                    onChange={onChange}
                    helpText="Automatically update installed sections when new versions are available"
                  />
                )}
              />

              <Controller
                name="notifications"
                control={control}
                render={({ field: { value, onChange } }) => (
                  <Checkbox
                    label="Email notifications"
                    checked={value}
                    onChange={onChange}
                    helpText="Receive email notifications about updates, new features, and community activity"
                  />
                )}
              />

              <Controller
                name="theme"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    label="App Theme"
                    options={themeOptions}
                    helpText="Choose your preferred app appearance"
                  />
                )}
              />
            </FormLayout>
          </Card>

          <Card sectioned title="Data & Privacy">
            <Stack vertical spacing="loose">
              <Banner status="info">
                <p>
                  SectionPack respects your privacy and follows GDPR compliance standards. 
                  We only collect data necessary to provide our services.
                </p>
              </Banner>

              <Stack vertical spacing="tight">
                <Button>Export My Data</Button>
                <Button destructive>Delete My Account</Button>
              </Stack>

              <TextStyle variation="subdued">
                For more information, read our{' '}
                <Button plain url="https://sectionpack.com/privacy" external>
                  Privacy Policy
                </Button>{' '}
                and{' '}
                <Button plain url="https://sectionpack.com/terms" external>
                  Terms of Service
                </Button>
                .
              </TextStyle>
            </Stack>
          </Card>

          <Card sectioned title="Danger Zone">
            <Stack vertical spacing="loose">
              <Banner status="critical">
                <p>
                  These actions are irreversible. Please proceed with caution.
                </p>
              </Banner>

              <Stack vertical spacing="tight">
                <Button destructive>Reset All Settings</Button>
                <Button destructive>Uninstall SectionPack</Button>
              </Stack>
            </Stack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
};
