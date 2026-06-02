import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

const sidebar: SidebarsConfig = {
  apisidebar: [
    {
      type: "doc",
      id: "api/omnatal-backend",
    },
    {
      type: "category",
      label: "Auth",
      items: [
        {
          type: "doc",
          id: "api/register-api-v-1-auth-register-post",
          label: "Register",
          className: "api-method post",
        },
        {
          type: "doc",
          id: "api/login-api-v-1-auth-login-post",
          label: "Login",
          className: "api-method post",
        },
        {
          type: "doc",
          id: "api/refresh-api-v-1-auth-refresh-post",
          label: "Refresh",
          className: "api-method post",
        },
        {
          type: "doc",
          id: "api/logout-api-v-1-auth-logout-post",
          label: "Logout",
          className: "api-method post",
        },
        {
          type: "doc",
          id: "api/get-me-api-v-1-auth-me-get",
          label: "Get Me",
          className: "api-method get",
        },
        {
          type: "doc",
          id: "api/register-device-api-v-1-auth-device-token-post",
          label: "Register Device",
          className: "api-method post",
        },
      ],
    },
    {
      type: "category",
      label: "Patient",
      items: [
        {
          type: "doc",
          id: "api/get-profile-api-v-1-patient-profile-get",
          label: "Get Profile",
          className: "api-method get",
        },
        {
          type: "doc",
          id: "api/update-profile-api-v-1-patient-profile-put",
          label: "Update Profile",
          className: "api-method put",
        },
      ],
    },
    {
      type: "category",
      label: "Sync",
      items: [
        {
          type: "doc",
          id: "api/sync-push-api-v-1-sync-post",
          label: "Sync Push",
          className: "api-method post",
        },
        {
          type: "doc",
          id: "api/sync-pull-api-v-1-sync-pull-get",
          label: "Sync Pull",
          className: "api-method get",
        },
      ],
    },
    {
      type: "category",
      label: "Risk",
      items: [
        {
          type: "doc",
          id: "api/evaluate-risk-api-v-1-risk-evaluate-post",
          label: "Evaluate Risk",
          className: "api-method post",
        },
        {
          type: "doc",
          id: "api/get-latest-risk-api-v-1-risk-latest-get",
          label: "Get Latest Risk",
          className: "api-method get",
        },
        {
          type: "doc",
          id: "api/get-risk-history-api-v-1-risk-history-get",
          label: "Get Risk History",
          className: "api-method get",
        },
      ],
    },
    {
      type: "category",
      label: "CHW",
      items: [
        {
          type: "doc",
          id: "api/get-patients-api-v-1-chw-patients-get",
          label: "Get Patients",
          className: "api-method get",
        },
        {
          type: "doc",
          id: "api/get-patient-detail-api-v-1-chw-patients-patient-id-get",
          label: "Get Patient Detail",
          className: "api-method get",
        },
        {
          type: "doc",
          id: "api/add-clinical-reading-api-v-1-chw-patients-patient-id-readings-post",
          label: "Add Clinical Reading",
          className: "api-method post",
        },
        {
          type: "doc",
          id: "api/get-chw-alerts-api-v-1-chw-alerts-get",
          label: "Get Chw Alerts",
          className: "api-method get",
        },
      ],
    },
    {
      type: "category",
      label: "UNTAGGED",
      items: [
        {
          type: "doc",
          id: "api/health-check-health-get",
          label: "Health Check",
          className: "api-method get",
        },
      ],
    },
  ],
};

export default sidebar.apisidebar;
