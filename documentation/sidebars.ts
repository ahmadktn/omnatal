import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
import apiSidebar from './docs/api/sidebar';

const sidebars: SidebarsConfig = {
  tutorialSidebar: [
    'intro',
    {
      type: 'category',
      label: 'API Reference',
      link: {
        type: 'generated-index',
        title: 'Omnatal API',
        description: 'Complete API reference for the Omnatal backend.',
        slug: '/api',
      },
      items: apiSidebar as any,
    },
    {
      type: 'category',
      label: 'Backend',
      items: [
        'backend/risk-engine',
        'backend/offline-sync',
        'backend/security-pii',
      ],
    },
    {
      type: 'category',
      label: 'Architecture',
      items: [
        'architecture/overview',
      ],
    },
    {
      type: 'category',
      label: 'Project',
      items: [
        'project/backend-prd',
        'project/system-design',
        'project/work-plan',
      ],
    },
  ],
};

export default sidebars;
