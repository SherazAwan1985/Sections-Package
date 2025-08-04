import React, { useState } from 'react';
import {
  Page,
  Layout,
  Card,
  Stack,
  Button,
  ResourceList,
  ResourceItem,
  Avatar,
  Badge,
  TextStyle,
  DisplayText,
  EmptyState,
  Modal,
  Select,
  Banner,
} from '@shopify/polaris';
import { useQuery } from 'react-query';
import { useAppBridge } from '@shopify/app-bridge-react';
import { authenticatedFetch } from '@shopify/app-bridge-utils';
import toast from 'react-hot-toast';

interface Theme {
  id: number;
  name: string;
  role: string;
  theme_store_id: number;
  previewable: boolean;
  processing: boolean;
  created_at: string;
  updated_at: string;
}

interface ThemeAsset {
  key: string;
  size: number;
  content_type: string;
  created_at: string;
  updated_at: string;
}

export const Themes: React.FC = () => {
  const app = useAppBridge();
  const fetch = authenticatedFetch(app);
  
  const [selectedTheme, setSelectedTheme] = useState<Theme | null>(null);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [selectedSection, setSelectedSection] = useState('');

  const { data: themes, isLoading: themesLoading } = useQuery<Theme[]>(
    'themes',
    async () => {
      const response = await fetch('/api/themes');
      if (!response.ok) throw new Error('Failed to fetch themes');
      const data = await response.json();
      return data.themes;
    }
  );

  const { data: sections } = useQuery(
    'my-sections',
    async () => {
      const response = await fetch('/api/sections?limit=100');
      if (!response.ok) throw new Error('Failed to fetch sections');
      const data = await response.json();
      return data.sections;
    }
  );

  const { data: themeAssets, isLoading: assetsLoading } = useQuery(
    ['theme-assets', selectedTheme?.id],
    async () => {
      if (!selectedTheme) return [];
      const response = await fetch(`/api/themes/${selectedTheme.id}/assets`);
      if (!response.ok) throw new Error('Failed to fetch theme assets');
      const data = await response.json();
      return data.sections;
    },
    {
      enabled: !!selectedTheme,
    }
  );

  const installSection = async () => {
    if (!selectedTheme || !selectedSection) return;

    try {
      const section = sections?.find((s: any) => s._id === selectedSection);
      if (!section) return;

      const response = await fetch(`/api/themes/${selectedTheme.id}/install-section`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sectionName: section.name.toLowerCase().replace(/\s+/g, '-'),
          liquidCode: section.liquid,
          backup: true,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        if (error.existing) {
          // Section exists, ask for confirmation
          const confirmed = window.confirm(
            `A section with this name already exists. Do you want to overwrite it?`
          );
          if (confirmed) {
            // Retry with overwrite flag
            const retryResponse = await fetch(`/api/themes/${selectedTheme.id}/install-section`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                sectionName: section.name.toLowerCase().replace(/\s+/g, '-'),
                liquidCode: section.liquid,
                backup: true,
                overwrite: true,
              }),
            });
            
            if (retryResponse.ok) {
              toast.success('Section installed successfully!');
              setShowInstallModal(false);
              setSelectedSection('');
            } else {
              throw new Error('Failed to install section');
            }
          }
          return;
        }
        throw new Error(error.error || 'Failed to install section');
      }

      toast.success('Section installed successfully!');
      setShowInstallModal(false);
      setSelectedSection('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to install section');
    }
  };

  const getThemeBadge = (theme: Theme) => {
    if (theme.role === 'main') return <Badge status="success">Live</Badge>;
    if (theme.role === 'unpublished') return <Badge status="attention">Draft</Badge>;
    return <Badge>{theme.role}</Badge>;
  };

  return (
    <Page
      title="Themes"
      subtitle="Manage your store themes and install sections"
    >
      <Layout>
        <Layout.Section secondary>
          <Card
            title="Store Themes"
            sectioned
          >
            {themesLoading ? (
              <div>Loading themes...</div>
            ) : themes && themes.length > 0 ? (
              <ResourceList
                resourceName={{ singular: 'theme', plural: 'themes' }}
                items={themes}
                renderItem={(theme) => (
                  <ResourceItem
                    id={theme.id.toString()}
                    onClick={() => setSelectedTheme(theme)}
                    accessibilityLabel={`Select theme ${theme.name}`}
                  >
                    <Stack alignment="center">
                      <Avatar customer size="medium" name={theme.name} />
                      <Stack.Item fill>
                        <Stack vertical spacing="extraTight">
                          <Stack alignment="center">
                            <DisplayText size="small">{theme.name}</DisplayText>
                            {getThemeBadge(theme)}
                          </Stack>
                          <TextStyle variation="subdued">
                            Theme ID: {theme.id}
                          </TextStyle>
                          {theme.processing && (
                            <TextStyle variation="subdued">
                              Processing...
                            </TextStyle>
                          )}
                        </Stack>
                      </Stack.Item>
                      <Button
                        size="slim"
                        pressed={selectedTheme?.id === theme.id}
                        onClick={() => setSelectedTheme(theme)}
                      >
                        {selectedTheme?.id === theme.id ? 'Selected' : 'Select'}
                      </Button>
                    </Stack>
                  </ResourceItem>
                )}
              />
            ) : (
              <EmptyState
                heading="No themes found"
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>Unable to load your store themes.</p>
              </EmptyState>
            )}
          </Card>
        </Layout.Section>

        <Layout.Section>
          {selectedTheme ? (
            <Card
              title={`${selectedTheme.name} - Sections`}
              sectioned
              actions={[
                {
                  content: 'Install Section',
                  onAction: () => setShowInstallModal(true),
                  disabled: !sections || sections.length === 0,
                },
              ]}
            >
              <Banner status="info">
                <p>
                  Selected theme: <strong>{selectedTheme.name}</strong> ({getThemeBadge(selectedTheme)})
                </p>
              </Banner>

              {assetsLoading ? (
                <div style={{ padding: '20px', textAlign: 'center' }}>
                  Loading theme sections...
                </div>
              ) : themeAssets && themeAssets.length > 0 ? (
                <ResourceList
                  resourceName={{ singular: 'section', plural: 'sections' }}
                  items={themeAssets}
                  renderItem={(asset: ThemeAsset) => (
                    <ResourceItem
                      id={asset.key}
                      accessibilityLabel={`Theme section ${asset.key}`}
                    >
                      <Stack alignment="center">
                        <Avatar customer size="medium" name={asset.key} />
                        <Stack.Item fill>
                          <Stack vertical spacing="extraTight">
                            <DisplayText size="small">
                              {asset.key.replace('sections/', '').replace('.liquid', '')}
                            </DisplayText>
                            <TextStyle variation="subdued">
                              {asset.key} • {Math.round(asset.size / 1024)}KB
                            </TextStyle>
                            <TextStyle variation="subdued">
                              Last modified: {new Date(asset.updated_at).toLocaleDateString()}
                            </TextStyle>
                          </Stack>
                        </Stack.Item>
                        <Badge>Liquid</Badge>
                      </Stack>
                    </ResourceItem>
                  )}
                />
              ) : (
                <EmptyState
                  heading="No sections found"
                  image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                >
                  <p>This theme doesn't have any custom sections yet.</p>
                </EmptyState>
              )}
            </Card>
          ) : (
            <Card sectioned>
              <EmptyState
                heading="Select a theme"
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>Choose a theme from the left to view and manage its sections.</p>
              </EmptyState>
            </Card>
          )}
        </Layout.Section>
      </Layout>

      <Modal
        open={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        title="Install Section to Theme"
        primaryAction={{
          content: 'Install',
          onAction: installSection,
          disabled: !selectedSection,
        }}
        secondaryActions={[
          {
            content: 'Cancel',
            onAction: () => setShowInstallModal(false),
          },
        ]}
      >
        <Modal.Section>
          <Stack vertical>
            <Banner status="warning">
              <p>
                Installing a section will add it to your theme. A backup will be created if a section with the same name already exists.
              </p>
            </Banner>

            <Select
              label="Select Section to Install"
              options={[
                { label: 'Choose a section...', value: '' },
                ...(sections?.map((section: any) => ({
                  label: `${section.name} (${section.category})`,
                  value: section._id,
                })) || []),
              ]}
              value={selectedSection}
              onChange={setSelectedSection}
            />

            {selectedSection && (
              <div>
                <TextStyle variation="subdued">
                  The section will be installed as: <code>
                    sections/{sections?.find((s: any) => s._id === selectedSection)?.name.toLowerCase().replace(/\s+/g, '-')}.liquid
                  </code>
                </TextStyle>
              </div>
            )}
          </Stack>
        </Modal.Section>
      </Modal>
    </Page>
  );
};
