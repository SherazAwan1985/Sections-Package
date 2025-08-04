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
  ResourceList,
  ResourceItem,
  Avatar,
  Badge,
  EmptyState,
  Modal,
} from '@shopify/polaris';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { useQuery } from 'react-query';
import { useAppBridge } from '@shopify/app-bridge-react';
import { authenticatedFetch } from '@shopify/app-bridge-utils';
import toast from 'react-hot-toast';

interface PackageFormData {
  name: string;
  description: string;
  category: string;
  sections: Array<{ sectionId: string; order: number }>;
  isPublic: boolean;
  pricing: {
    type: 'free' | 'paid';
    amount: number;
  };
}

export const PackageEditor: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const app = useAppBridge();
  const fetch = authenticatedFetch(app);
  
  const [showSectionModal, setShowSectionModal] = useState(false);
  
  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<PackageFormData>({
    defaultValues: {
      name: '',
      description: '',
      category: 'custom',
      sections: [],
      isPublic: false,
      pricing: {
        type: 'free',
        amount: 0,
      },
    },
  });

  const { data: availableSections } = useQuery(
    'available-sections',
    async () => {
      const response = await fetch('/api/sections?limit=100');
      if (!response.ok) throw new Error('Failed to fetch sections');
      const data = await response.json();
      return data.sections;
    }
  );

  const categories = [
    { label: 'Complete Theme', value: 'complete-theme' },
    { label: 'Landing Page', value: 'landing-page' },
    { label: 'Product Showcase', value: 'product-showcase' },
    { label: 'Blog Template', value: 'blog-template' },
    { label: 'Custom', value: 'custom' },
  ];

  const watchedSections = watch('sections');
  const watchedPricingType = watch('pricing.type');

  const addSection = (sectionId: string) => {
    const newSection = {
      sectionId,
      order: watchedSections.length,
    };
    setValue('sections', [...watchedSections, newSection]);
    setShowSectionModal(false);
  };

  const removeSection = (index: number) => {
    const updatedSections = watchedSections.filter((_, i) => i !== index);
    setValue('sections', updatedSections);
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
    const newSections = [...watchedSections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    
    if (targetIndex >= 0 && targetIndex < newSections.length) {
      [newSections[index], newSections[targetIndex]] = [newSections[targetIndex], newSections[index]];
      setValue('sections', newSections);
    }
  };

  const onSubmit = async (data: PackageFormData) => {
    try {
      if (data.sections.length === 0) {
        toast.error('Please add at least one section to your package');
        return;
      }

      console.log('Saving package:', data);
      toast.success(isEditing ? 'Package updated successfully!' : 'Package created successfully!');
      navigate('/packages');
    } catch (error) {
      toast.error('Failed to save package');
    }
  };

  const selectedSectionIds = watchedSections.map(s => s.sectionId);
  const unselectedSections = availableSections?.filter(
    (section: any) => !selectedSectionIds.includes(section._id)
  ) || [];

  return (
    <Page
      title={isEditing ? 'Edit Package' : 'Create Package'}
      breadcrumbs={[{ content: 'Packages', url: '/packages' }]}
      primaryAction={{
        content: isEditing ? 'Update Package' : 'Create Package',
        onAction: handleSubmit(onSubmit),
      }}
      secondaryActions={[
        {
          content: 'Cancel',
          onAction: () => navigate('/packages'),
        },
      ]}
    >
      <Layout>
        <Layout.Section secondary>
          <Card sectioned title="Package Details">
            <FormLayout>
              <Controller
                name="name"
                control={control}
                rules={{ required: 'Package name is required' }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Package Name"
                    error={errors.name?.message}
                    helpText="A descriptive name for your package"
                  />
                )}
              />

              <Controller
                name="description"
                control={control}
                rules={{ required: 'Description is required' }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Description"
                    multiline={4}
                    error={errors.description?.message}
                    helpText="Describe what this package includes and its purpose"
                  />
                )}
              />

              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    label="Category"
                    options={categories}
                    helpText="Choose the most appropriate category"
                  />
                )}
              />

              <Controller
                name="pricing.type"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    label="Pricing"
                    options={[
                      { label: 'Free', value: 'free' },
                      { label: 'Paid', value: 'paid' },
                    ]}
                  />
                )}
              />

              {watchedPricingType === 'paid' && (
                <Controller
                  name="pricing.amount"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Price (USD)"
                      type="number"
                      prefix="$"
                      value={field.value?.toString() || '0'}
                      onChange={(value) => field.onChange(parseFloat(value) || 0)}
                    />
                  )}
                />
              )}

              <Controller
                name="isPublic"
                control={control}
                render={({ field: { value, onChange } }) => (
                  <Checkbox
                    label="Make this package public"
                    checked={value}
                    onChange={onChange}
                    helpText="Public packages can be discovered and installed by other merchants"
                  />
                )}
              />
            </FormLayout>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card
            title="Package Sections"
            sectioned
            actions={[
              {
                content: 'Add Section',
                onAction: () => setShowSectionModal(true),
              },
            ]}
          >
            {watchedSections.length > 0 ? (
              <ResourceList
                resourceName={{ singular: 'section', plural: 'sections' }}
                items={watchedSections.map((item, index) => ({
                  ...item,
                  index,
                  section: availableSections?.find((s: any) => s._id === item.sectionId),
                }))}
                renderItem={(item: any) => {
                  const { section, index } = item;
                  if (!section) return null;

                  return (
                    <ResourceItem
                      id={section._id}
                      accessibilityLabel={`Section ${section.name}`}
                    >
                      <Stack alignment="center">
                        <Avatar customer size="medium" name={section.name} />
                        <Stack.Item fill>
                          <Stack vertical spacing="extraTight">
                            <Stack alignment="center">
                              <span style={{ fontWeight: 'bold' }}>{section.name}</span>
                              <Badge>{section.category}</Badge>
                            </Stack>
                            <span style={{ color: '#6d7175' }}>
                              {section.description}
                            </span>
                          </Stack>
                        </Stack.Item>
                        <Stack>
                          <Button
                            size="slim"
                            disabled={index === 0}
                            onClick={() => moveSection(index, 'up')}
                          >
                            ↑
                          </Button>
                          <Button
                            size="slim"
                            disabled={index === watchedSections.length - 1}
                            onClick={() => moveSection(index, 'down')}
                          >
                            ↓
                          </Button>
                          <Button
                            size="slim"
                            destructive
                            onClick={() => removeSection(index)}
                          >
                            Remove
                          </Button>
                        </Stack>
                      </Stack>
                    </ResourceItem>
                  );
                }}
              />
            ) : (
              <EmptyState
                heading="No sections added"
                action={{
                  content: 'Add your first section',
                  onAction: () => setShowSectionModal(true),
                }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>Add sections to create your package.</p>
              </EmptyState>
            )}
          </Card>
        </Layout.Section>
      </Layout>

      <Modal
        open={showSectionModal}
        onClose={() => setShowSectionModal(false)}
        title="Add Section to Package"
        primaryAction={{
          content: 'Cancel',
          onAction: () => setShowSectionModal(false),
        }}
      >
        <Modal.Section>
          {unselectedSections.length > 0 ? (
            <ResourceList
              resourceName={{ singular: 'section', plural: 'sections' }}
              items={unselectedSections}
              renderItem={(section: any) => (
                <ResourceItem
                  id={section._id}
                  onClick={() => addSection(section._id)}
                  accessibilityLabel={`Add section ${section.name}`}
                >
                  <Stack alignment="center">
                    <Avatar customer size="medium" name={section.name} />
                    <Stack.Item fill>
                      <Stack vertical spacing="extraTight">
                        <Stack alignment="center">
                          <span style={{ fontWeight: 'bold' }}>{section.name}</span>
                          <Badge>{section.category}</Badge>
                        </Stack>
                        <span style={{ color: '#6d7175' }}>
                          {section.description}
                        </span>
                      </Stack>
                    </Stack.Item>
                    <Button size="slim" onClick={() => addSection(section._id)}>
                      Add
                    </Button>
                  </Stack>
                </ResourceItem>
              )}
            />
          ) : (
            <EmptyState
              heading="No available sections"
              image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
            >
              <p>All your sections are already added to this package.</p>
            </EmptyState>
          )}
        </Modal.Section>
      </Modal>
    </Page>
  );
};
