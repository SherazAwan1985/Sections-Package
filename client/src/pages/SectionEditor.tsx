import React, { useState } from 'react';
import {
  Page,
  Layout,
  Card,
  Stack,
  TextField,
  Select,
  TextContainer,
  Button,
  FormLayout,
  Checkbox,
  Tag,
  Banner,
} from '@shopify/polaris';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism';
import toast from 'react-hot-toast';

interface SectionFormData {
  name: string;
  description: string;
  category: string;
  tags: string[];
  liquid: string;
  schema: string;
  css: string;
  javascript: string;
  isPublic: boolean;
}

export const SectionEditor: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  
  const [activeTab, setActiveTab] = useState('liquid');
  const [tagInput, setTagInput] = useState('');
  
  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<SectionFormData>({
    defaultValues: {
      name: '',
      description: '',
      category: 'custom',
      tags: [],
      liquid: `{% comment %}
  Section: {{ section.settings.title }}
  Description: Add your section description here
{% endcomment %}

<div class="section-wrapper">
  {% if section.settings.title != blank %}
    <h2 class="section-title">{{ section.settings.title }}</h2>
  {% endif %}
  
  {% if section.settings.content != blank %}
    <div class="section-content">
      {{ section.settings.content }}
    </div>
  {% endif %}
</div>

{% schema %}
{
  "name": "Custom Section",
  "settings": [
    {
      "type": "text",
      "id": "title",
      "label": "Section Title",
      "default": "Custom Section"
    },
    {
      "type": "richtext",
      "id": "content",
      "label": "Content",
      "default": "<p>Add your content here</p>"
    }
  ],
  "presets": [
    {
      "name": "Custom Section"
    }
  ]
}
{% endschema %}`,
      schema: '',
      css: `.section-wrapper {
  padding: 40px 0;
}

.section-title {
  font-size: 2rem;
  font-weight: bold;
  margin-bottom: 1rem;
  text-align: center;
}

.section-content {
  max-width: 800px;
  margin: 0 auto;
  text-align: center;
}`,
      javascript: '',
      isPublic: false,
    },
  });

  const categories = [
    { label: 'Hero', value: 'hero' },
    { label: 'Product', value: 'product' },
    { label: 'Collection', value: 'collection' },
    { label: 'Testimonial', value: 'testimonial' },
    { label: 'Feature', value: 'feature' },
    { label: 'Footer', value: 'footer' },
    { label: 'Header', value: 'header' },
    { label: 'Custom', value: 'custom' },
  ];

  const tabs = [
    { id: 'liquid', label: 'Liquid Template' },
    { id: 'css', label: 'CSS Styles' },
    { id: 'javascript', label: 'JavaScript' },
  ];

  const watchedTags = watch('tags');

  const addTag = () => {
    if (tagInput.trim() && !watchedTags.includes(tagInput.trim())) {
      setValue('tags', [...watchedTags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setValue('tags', watchedTags.filter(tag => tag !== tagToRemove));
  };

  const onSubmit = async (data: SectionFormData) => {
    try {
      // Extract schema from liquid template
      const schemaMatch = data.liquid.match(/{% schema %}([\s\S]*?){% endschema %}/);
      let schema = {};
      
      if (schemaMatch) {
        try {
          schema = JSON.parse(schemaMatch[1].trim());
        } catch (e) {
          toast.error('Invalid JSON in schema block');
          return;
        }
      }

      const sectionData = {
        ...data,
        schema,
      };

      // Here you would make the API call to save the section
      console.log('Saving section:', sectionData);
      toast.success(isEditing ? 'Section updated successfully!' : 'Section created successfully!');
      navigate('/sections');
    } catch (error) {
      toast.error('Failed to save section');
    }
  };

  return (
    <Page
      title={isEditing ? 'Edit Section' : 'Create Section'}
      breadcrumbs={[{ content: 'Sections', url: '/sections' }]}
      primaryAction={{
        content: isEditing ? 'Update Section' : 'Create Section',
        onAction: handleSubmit(onSubmit),
      }}
      secondaryActions={[
        {
          content: 'Cancel',
          onAction: () => navigate('/sections'),
        },
      ]}
    >
      <Layout>
        <Layout.Section>
          <Card sectioned>
            <FormLayout>
              <Controller
                name="name"
                control={control}
                rules={{ required: 'Section name is required' }}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Section Name"
                    error={errors.name?.message}
                    helpText="A descriptive name for your section"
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
                    multiline={3}
                    error={errors.description?.message}
                    helpText="Describe what this section does and how to use it"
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
                    helpText="Choose the most appropriate category for your section"
                  />
                )}
              />

              <Stack vertical>
                <Stack>
                  <TextField
                    label="Tags"
                    value={tagInput}
                    onChange={setTagInput}
                    onKeyPress={(e) => e.key === 'Enter' && addTag()}
                    helpText="Add tags to help others find your section"
                  />
                  <Button onClick={addTag}>Add Tag</Button>
                </Stack>
                {watchedTags.length > 0 && (
                  <Stack spacing="tight">
                    {watchedTags.map((tag) => (
                      <Tag key={tag} onRemove={() => removeTag(tag)}>
                        {tag}
                      </Tag>
                    ))}
                  </Stack>
                )}
              </Stack>

              <Controller
                name="isPublic"
                control={control}
                render={({ field: { value, onChange } }) => (
                  <Checkbox
                    label="Make this section public"
                    checked={value}
                    onChange={onChange}
                    helpText="Public sections can be discovered and used by other merchants"
                  />
                )}
              />
            </FormLayout>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <div style={{ borderBottom: '1px solid #e1e3e5' }}>
              <Stack>
                {tabs.map((tab) => (
                  <Button
                    key={tab.id}
                    plain
                    pressed={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </Button>
                ))}
              </Stack>
            </div>

            <div style={{ padding: '16px' }}>
              {activeTab === 'liquid' && (
                <Stack vertical>
                  <Banner status="info">
                    <p>
                      Include your section schema within {% schema %} tags at the end of your Liquid template.
                    </p>
                  </Banner>
                  <Controller
                    name="liquid"
                    control={control}
                    rules={{ required: 'Liquid template is required' }}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Liquid Template"
                        multiline={20}
                        error={errors.liquid?.message}
                        helpText="Write your Liquid template code here"
                      />
                    )}
                  />
                </Stack>
              )}

              {activeTab === 'css' && (
                <Controller
                  name="css"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="CSS Styles"
                      multiline={15}
                      helpText="Add custom CSS styles for your section"
                    />
                  )}
                />
              )}

              {activeTab === 'javascript' && (
                <Controller
                  name="javascript"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="JavaScript"
                      multiline={15}
                      helpText="Add custom JavaScript for your section (optional)"
                    />
                  )}
                />
              )}
            </div>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
};
