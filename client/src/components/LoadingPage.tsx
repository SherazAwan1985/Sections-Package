import React from 'react';
import { Page, Card, Spinner, Stack, DisplayText } from '@shopify/polaris';

interface LoadingPageProps {
  message?: string;
}

export const LoadingPage: React.FC<LoadingPageProps> = ({ 
  message = 'Loading SectionPack...' 
}) => {
  return (
    <Page>
      <Card sectioned>
        <Stack alignment="center" distribution="center" vertical>
          <Spinner size="large" />
          <DisplayText size="medium">{message}</DisplayText>
        </Stack>
      </Card>
    </Page>
  );
};
