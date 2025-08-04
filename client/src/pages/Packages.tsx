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

interface Package {
  _id: string;
  name: string;
  description: string;
  category: string;
  author: {
    shopDomain: string;
    shopName: string;
  };
  sections: Array<{
    sectionId: {
      name: string;
      category: string;
    };
  }>;
  stats: {
    downloads: number;
    installs: number;
    rating: {
      average: number;
      count: number;
    };
  };
  pricing: {
    type: string;
    amount: number;
  };
  isPublic: boolean;
  createdAt: string;
}

export const Packages: React.FC = () => {
  const navigate = useNavigate();
  const app = useAppBridge();
  const fetch = authenticatedFetch(app);

  const [filters, setFilters] = useState({
    category: '',
    search: '',
    sort: 'recent',
  });
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery(
    ['packages', filters, page],
    async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12',
        ...(filters.category && { category: filters.category }),
        ...(filters.search && { search: filters.search }),
        sort: filters.sort,
      });

      const response = await fetch(`/api/packages?${params}`);
      if (!response.ok) throw new Error('Failed to fetch packages');
      return response.json();
    }
  );

  const categories = [
    { label: 'All Categories', value: '' },
    { label: 'Complete Theme', value: 'complete-theme' },
    { label: 'Landing Page', value: 'landing-page' },
    { label: 'Product Showcase', value: 'product-showcase' },
    { label: 'Blog Template', value: 'blog-template' },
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
      title="Packages"
      subtitle="Browse and manage section packages"
      primaryAction={{
        content: 'Create Package',
        onAction: () => navigate('/packages/new'),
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
                  {data?.pagination.total || 0} packages found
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
                Loading packages...
              </div>
            ) : data?.packages && data.packages.length > 0 ? (
              <>
                <ResourceList
                  resourceName={{ singular: 'package', plural: 'packages' }}
                  items={data.packages}
                  renderItem={(pkg: Package) => {
                    const { _id, name, description, category, author, sections, stats, pricing, isPublic, createdAt } = pkg;
                    const isOwn = author.shopDomain === 'current-shop'; // This would be dynamic
                    
                    return (
                      <ResourceItem
                        id={_id}
                        onClick={() => navigate(`/packages/${_id}`)}
                        accessibilityLabel={`View package ${name}`}
                      >
                        <Stack alignment="center">
                          <Avatar customer size="medium" name={name} />
                          <Stack.Item fill>
                            <Stack vertical spacing="extraTight">
                              <Stack alignment="center">
                                <DisplayText size="small">{name}</DisplayText>
                                {isOwn && <Badge status="info">Mine</Badge>}
                                {!isPublic && <Badge status="attention">Private</Badge>}
                                {pricing.type === 'paid' && (
                                  <Badge status="success">${pricing.amount}</Badge>
                                )}
                              </Stack>
                              <TextStyle variation="subdued">
                                {description.length > 120 
                                  ? `${description.substring(0, 120)}...` 
                                  : description
                                }
                              </TextStyle>
                              <Stack spacing="tight">
                                <TextStyle variation="subdued">
                                  by {author.shopName}
                                </TextStyle>
                                <TextStyle variation="subdued">•</TextStyle>
                                <TextStyle variation="subdued">
                                  {sections.length} sections
                                </TextStyle>
                                <TextStyle variation="subdued">•</TextStyle>
                                <TextStyle variation="subdued">
                                  {stats.installs} installs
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
                              primary={pricing.type === 'free'}
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/packages/${_id}`);
                              }}
                            >
                              {pricing.type === 'free' ? 'Install' : 'View'}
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
                heading="No packages found"
                action={{
                  content: 'Create your first package',
                  onAction: () => navigate('/packages/new'),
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
