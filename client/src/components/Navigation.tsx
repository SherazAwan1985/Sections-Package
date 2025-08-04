import React from 'react';
import { Navigation as PolarisNavigation } from '@shopify/polaris';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  HomeMinor,
  ProductsMinor,
  PackageMinor,
  ThemesMajor,
  SettingsMinor,
} from '@shopify/polaris-icons';

export const Navigation: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const navigationItems = [
    {
      url: '/dashboard',
      label: 'Dashboard',
      icon: HomeMinor,
      selected: location.pathname === '/dashboard',
    },
    {
      url: '/sections',
      label: 'Sections',
      icon: ProductsMinor,
      selected: location.pathname.startsWith('/sections'),
      subNavigationItems: [
        {
          url: '/sections',
          label: 'Browse Sections',
          selected: location.pathname === '/sections',
        },
        {
          url: '/sections/new',
          label: 'Create Section',
          selected: location.pathname === '/sections/new',
        },
      ],
    },
    {
      url: '/packages',
      label: 'Packages',
      icon: PackageMinor,
      selected: location.pathname.startsWith('/packages'),
      subNavigationItems: [
        {
          url: '/packages',
          label: 'Browse Packages',
          selected: location.pathname === '/packages',
        },
        {
          url: '/packages/new',
          label: 'Create Package',
          selected: location.pathname === '/packages/new',
        },
      ],
    },
    {
      url: '/themes',
      label: 'Themes',
      icon: ThemesMajor,
      selected: location.pathname === '/themes',
    },
    {
      url: '/settings',
      label: 'Settings',
      icon: SettingsMinor,
      selected: location.pathname === '/settings',
    },
  ];

  const handleNavigation = (item: any) => {
    navigate(item.url);
  };

  return (
    <PolarisNavigation location={location.pathname}>
      <PolarisNavigation.Section
        items={navigationItems.map(item => ({
          ...item,
          onClick: () => handleNavigation(item),
          subNavigationItems: item.subNavigationItems?.map(subItem => ({
            ...subItem,
            onClick: () => handleNavigation(subItem),
          })),
        }))}
      />
    </PolarisNavigation>
  );
};
