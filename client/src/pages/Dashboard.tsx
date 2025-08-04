import React from 'react';
import {
  Page,
  Layout,
  Card,
  Stack,
  DisplayText,
  TextStyle,
  Button,
  ResourceList,
  ResourceItem,
  Avatar,
  Badge,
  EmptyState,
} from '@shopify/polaris';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { useAppBridge } from '@shopify/app-bridge-react';
import { authenticatedFetch } from '@shopify/app-bridge-utils';
import { useAuthContext } from '../contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';

interface DashboardStats {
  totalSections: number;
  totalPackages: number;
  totalDownloads: number;
  totalViews: number;
}

interface RecentSection {
  _id: string;
  name: string;
  category: string;
  stats: {
    downloads: number;
    views: number;
  };
  createdAt: string;
}

export const Dashboard: React.FC = () => {
  const { user } = useAuthContext();
  const navigate = useNavigate();
  const app = useAppBridge();
  const fetch = authenticatedFetch(app);

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>(
    'dashboard-stats',
    async () => {
      const response = await fetch('/api/dashboard/stats');
      if (!response.ok) throw new Error('Failed to fetch stats');
      const data = await response.json();
      return data.stats;
    }
  );

  const { data: recentSections, isLoading: sectionsLoading } = useQuery<RecentSection[]>(
    'recent-sections',
    async () => {
      const response = await fetch('/api/sections?limit=5&sort=recent');
      if (!response.ok) throw new Error('Failed to fetch recent sections');
      const data = await response.json();
      return data.sections;
    }
  );

  const { data: featuredSections } = useQuery(
    'featured-sections',
    async () => {
      const response = await fetch('/api/sections/featured/popular?limit=3');
      if (!response.ok) throw new Error('Failed to fetch featured sections');
      const data = await response.json();
      return data.sections;
    }
  );

  const getSubscriptionBadge = () => {
    if (!user) return null;
    
    const { status } = user.subscription;
    const badgeStatus = status === 'active' ? 'success' : 
                       status === 'trial' ? 'attention' : 'critical';
    
    return <Badge status={badgeStatus}>{status.toUpperCase()}</Badge>;
  };

  const getTrialDaysLeft = () => {
    if (!user || user.subscription.status !== 'trial') return null;
    
    const trialEnd = new Date(user.subscription.trialEndsAt);
    const now = new Date();
    const daysLeft = Math.ceil((trialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    return daysLeft > 0 ? daysLeft : 0;
  };

  return (
    <Page
      title="Dashboard"
      subtitle={`Welcome back, ${user?.shopName || 'Merchant'}!`}
      primaryAction={{
        content: 'Create Section',
        onAction: () => navigate('/sections/new'),
      }}
      secondaryActions={[
        {
          content: 'Browse Marketplace',
          onAction: () => navigate('/sections'),
        },
      ]}
    >
      <Layout>
        {/* Subscription Status */}
        {user?.subscription.status === 'trial' && (
          <Layout.Section>
            <Card sectioned>
              <Stack alignment="center" distribution="equalSpacing">
                <Stack>
                  <DisplayText size="small">Trial Status</DisplayText>
                  <TextStyle variation="subdued">
                    {getTrialDaysLeft()} days remaining in your free trial
                  </TextStyle>
                </Stack>
                <Stack>
                  {getSubscriptionBadge()}
                  <Button primary>Upgrade Now</Button>
                </Stack>
              </Stack>
            </Card>
          </Layout.Section>
        )}

        {/* Stats Cards */}
        <Layout.Section>
          <Layout>
            <Layout.Section oneThird>
              <Card sectioned>
                <Stack vertical spacing="tight">
                  <DisplayText size="large">
                    {statsLoading ? '...' : stats?.totalSections || 0}
                  </DisplayText>
                  <TextStyle variation="subdued">My Sections</TextStyle>
                </Stack>
              </Card>
            </Layout.Section>
            <Layout.Section oneThird>
              <Card sectioned>
                <Stack vertical spacing="tight">
                  <DisplayText size="large">
                    {statsLoading ? '...' : stats?.totalPackages || 0}
                  </DisplayText>
                  <TextStyle variation="subdued">My Packages</TextStyle>
                </Stack>
              </Card>
            </Layout.Section>
            <Layout.Section oneThird>
              <Card sectioned>
                <Stack vertical spacing="tight">
                  <DisplayText size="large">
                    {statsLoading ? '...' : stats?.totalDownloads || 0}
                  </DisplayText>
                  <TextStyle variation="subdued">Total Downloads</TextStyle>
                </Stack>
              </Card>
            </Layout.Section>
          </Layout>
        </Layout.Section>

        <Layout>
          {/* Recent Sections */}
          <Layout.Section secondary>
            <Card
              title="Recent Sections"
              sectioned
              actions={[
                {
                  content: 'View all',
                  onAction: () => navigate('/sections'),
                },
              ]}
            >
              {sectionsLoading ? (
                <div>Loading...</div>
              ) : recentSections && recentSections.length > 0 ? (
                <ResourceList
                  resourceName={{ singular: 'section', plural: 'sections' }}
                  items={recentSections}
                  renderItem={(section) => {
                    const { _id, name, category, stats, createdAt } = section;
                    return (
                      <ResourceItem
                        id={_id}
                        onClick={() => navigate(`/sections/${_id}/edit`)}
                        accessibilityLabel={`View section ${name}`}
                      >
                        <Stack alignment="center">
                          <Avatar customer size="medium" name={name} />
                          <Stack.Item fill>
                            <Stack vertical spacing="extraTight">
                              <DisplayText size="small">{name}</DisplayText>
                              <TextStyle variation="subdued">
                                {category} • {stats.downloads} downloads • {stats.views} views
                              </TextStyle>
                              <TextStyle variation="subdued">
                                Created {formatDistanceToNow(new Date(createdAt))} ago
                              </TextStyle>
                            </Stack>
                          </Stack.Item>
                          <Badge>{category}</Badge>
                        </Stack>
                      </ResourceItem>
                    );
                  }}
                />
              ) : (
                <EmptyState
                  heading="No sections yet"
                  action={{
                    content: 'Create your first section',
                    onAction: () => navigate('/sections/new'),
                  }}
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>Start building reusable theme sections for your store.</p>
                </EmptyState>
              )}
            </Card>
          </Layout.Section>

          {/* Featured Sections */}
          <Layout.Section secondary>
            <Card
              title="Popular Sections"
              sectioned
              actions={[
                {
                  content: 'Browse marketplace',
                  onAction: () => navigate('/sections'),
                },
              ]}
            >
              {featuredSections && featuredSections.length > 0 ? (
                <ResourceList
                  resourceName={{ singular: 'section', plural: 'sections' }}
                  items={featuredSections}
                  renderItem={(section: any) => {
                    const { _id, name, category, author, stats } = section;
                    return (
                      <ResourceItem
                        id={_id}
                        onClick={() => navigate(`/sections/${_id}`)}
                        accessibilityLabel={`View section ${name}`}
                      >
                        <Stack alignment="center">
                          <Avatar customer size="medium" name={name} />
                          <Stack.Item fill>
                            <Stack vertical spacing="extraTight">
                              <DisplayText size="small">{name}</DisplayText>
                              <TextStyle variation="subdued">
                                by {author.shopName}
                              </TextStyle>
                              <TextStyle variation="subdued">
                                {stats.downloads} downloads • {stats.views} views
                              </TextStyle>
                            </Stack>
                          </Stack.Item>
                          <Badge>{category}</Badge>
                        </Stack>
                      </ResourceItem>
                    );
                  }}
                />
              ) : (
                <EmptyState
                  heading="No popular sections"
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>Popular sections from the community will appear here.</p>
                </EmptyState>
              )}
            </Card>
          </Layout.Section>
        </Layout>
      </Layout>
    </Page>
  );
};
