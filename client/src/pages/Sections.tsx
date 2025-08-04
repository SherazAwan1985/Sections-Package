import React, { useState } from 'react';
import {
  Page,
  Layout,
  Card,
  Stack,
  Button,
  Filters,
  ResourceList,
  ResourceItem,
  Avatar,
  Badge,
  TextStyle,
  DisplayText,
  EmptyState,
  Pagination,
  Select,
} from '@shopify/polaris';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { useAppBridge } from '@shopify/app-bridge-react';
import { authenticatedFetch } from '@shopify/app-bridge-utils';
import { formatDistanceToNow } from 'date-fns';

interface Section {
  _id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  author: {
    shopDomain: string;
    shopName: string;
  };
  stats: {
    downloads: number;
    views: number;
    rating: {
      average: number;
      count: number;
    };
  };
  isPublic: boolean;
  createdAt: string;
}

export const Sections: React.FC = () => {
  const navigate = useNavigate();
  const app = useAppBridge();
  const fetch = authenticatedFetch(app);

  const [filters, setFilters] = useState({
    category: '',
    search: '',
    tags: '',
    sort: 'recent',
  });
  const [page, setPage] = useState(1);

  const { data, isLoading, refetch } = useQuery(
    ['sections', filters, page],
    async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12',
        ...(filters.category && { category: filters.category }),
        ...(filters.search && { search: filters.search }),
        ...(filters.tags && { tags: filters.tags }),
        sort: filters.sort,
      });

      const response = await fetch(`/api/sections?${params}`);
      if (!response.ok) throw new Error('Failed to fetch sections');
      return response.json();
    }
  );

  const categories = [
    { label: 'All Categories', value: '' },
    { label: 'Hero', value: 'hero' },
    { label: 'Product', value: 'product' },
    { label: 'Collection', value: 'collection' },
    { label: 'Testimonial', value: 'testimonial' },
    { label: 'Feature', value: 'feature' },
    { label: 'Footer', value: 'footer' },
    { label: 'Header', value: 'header' },
    { label: 'Custom', value: 'custom' },
  ];

  const sortOptions = [
    { label: 'Most Recent', value: 'recent' },
    { label: 'Most Popular', value: 'popular' },
    { label: 'Highest Rated', value: 'rating' },
  ];

  const handleFiltersChange = (newFilters: any) => {
    setFilters({ ...filters, ...newFilters });
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      search: '',
      tags: '',
      sort: 'recent',
    });
    setPage(1);
  };

  const filterControls = [
    {
      key: 'category',
      label: 'Category',
      filter: (
        <Select
          label="Category"
          options={categories}
          value={filters.category}
          onChange={(value) => handleFiltersChange({ category: value })}
        />
      ),
    },
  ];

  const appliedFilters = [];
  if (filters.category) {
    appliedFilters.push({
      key: 'category',
      label: `Category: ${categories.find(c => c.value === filters.category)?.label}`,
      onRemove: () => handleFiltersChange({ category: '' }),
    });
  }
  if (filters.search) {
    appliedFilters.push({
      key: 'search',
      label: `Search: ${filters.search}`,
      onRemove: () => handleFiltersChange({ search: '' }),
    });
  }

  return (
    <Page
      title="Sections"
      subtitle="Browse and manage theme sections"
      primaryAction={{
        content: 'Create Section',
        onAction: () => navigate('/sections/new'),
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <div style={{ padding: '16px' }}>
              <Filters
                queryValue={filters.search}
                filters={filterControls}
                appliedFilters={appliedFilters}
                onQueryChange={(value) => handleFiltersChange({ search: value })}
                onQueryClear={() => handleFiltersChange({ search: '' })}
                onClearAll={clearFilters}
              />
            </div>
            
            <div style={{ padding: '0 16px 16px' }}>
              <Stack alignment="center" distribution="equalSpacing">
                <TextStyle variation="subdued">
                  {data?.pagination.total || 0} sections found
                </TextStyle>
                <Select
                  label="Sort by"
                  labelHidden
                  options={sortOptions}
                  value={filters.sort}
                  onChange={(value) => handleFiltersChange({ sort: value })}
                />
              </Stack>
            </div>

            {isLoading ? (
              <div style={{ padding: '40px', textAlign: 'center' }}>
                Loading sections...
              </div>
            ) : data?.sections && data.sections.length > 0 ? (
              <>
                <ResourceList
                  resourceName={{ singular: 'section', plural: 'sections' }}
                  items={data.sections}
                  renderItem={(section: Section) => {
                    const { _id, name, description, category, author, stats, isPublic, createdAt } = section;
                    const isOwn = author.shopDomain === 'current-shop'; // This would be dynamic
                    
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
                              <Stack alignment="center">
                                <DisplayText size="small">{name}</DisplayText>
                                {isOwn && <Badge status="info">Mine</Badge>}
                                {!isPublic && <Badge status="attention">Private</Badge>}
                              </Stack>
                              <TextStyle variation="subdued">
                                {description.length > 100 
                                  ? `${description.substring(0, 100)}...` 
                                  : description
                                }
                              </TextStyle>
                              <Stack spacing="tight">
                                <TextStyle variation="subdued">
                                  by {author.shopName}
                                </TextStyle>
                                <TextStyle variation="subdued">•</TextStyle>
                                <TextStyle variation="subdued">
                                  {stats.downloads} downloads
                                </TextStyle>
                                <TextStyle variation="subdued">•</TextStyle>
                                <TextStyle variation="subdued">
                                  {stats.views} views
                                </TextStyle>
                                {stats.rating.count > 0 && (
                                  <>
                                    <TextStyle variation="subdued">•</TextStyle>
                                    <TextStyle variation="subdued">
                                      ⭐ {stats.rating.average.toFixed(1)} ({stats.rating.count})
                                    </TextStyle>
                                  </>
                                )}
                              </Stack>
                              <TextStyle variation="subdued">
                                Created {formatDistanceToNow(new Date(createdAt))} ago
                              </TextStyle>
                            </Stack>
                          </Stack.Item>
                          <Stack vertical spacing="tight">
                            <Badge>{category}</Badge>
                            <Button
                              size="slim"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/sections/${_id}`);
                              }}
                            >
                              View
                            </Button>
                          </Stack>
                        </Stack>
                      </ResourceItem>
                    );
                  }}
                />
                
                {data.pagination.pages > 1 && (
                  <div style={{ padding: '16px', display: 'flex', justifyContent: 'center' }}>
                    <Pagination
                      hasPrevious={page > 1}
                      onPrevious={() => setPage(page - 1)}
                      hasNext={page < data.pagination.pages}
                      onNext={() => setPage(page + 1)}
                    />
                  </div>
                )}
              </>
            ) : (
              <EmptyState
                heading="No sections found"
                action={{
                  content: 'Create your first section',
                  onAction: () => navigate('/sections/new'),
                }}
                secondaryAction={{
                  content: 'Clear filters',
                  onAction: clearFilters,
                }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>Try adjusting your search or filter criteria.</p>
              </EmptyState>
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
};
