/**
 * Provider-aware contextual help for complex configuration choices.
 * Content is static and rendered as text by App to avoid injecting HTML.
 */

// Provider-independent parts of the catalog-creation topic, shared by AWS and Azure.
const CATALOG_CREATION_SHARED = Object.freeze({
  title: 'Catalog creation',
  whenToUse: Object.freeze([
    'Enable this option to deliver the workspace with a catalog that is ready for data immediately after deployment.',
    'Disable this option when catalogs and their storage are managed outside this deployment, for example by a central governance team.'
  ])
});
const CATALOG_CREATION_METASTORE_PRIVILEGES =
  'The deploying identity requires CREATE CATALOG, CREATE STORAGE CREDENTIAL, and CREATE EXTERNAL LOCATION on the metastore.';

class HelpContent {
  static topics = {
    'pricing-tier': {
      aws: {
        title: 'Databricks pricing tier',
        overview: 'The pricing tier determines which workspace networking and security capabilities are available. In this project, Back-end PrivateLink requires the Enterprise tier.',
        considerations: [
          'Premium supports the standard workspace topology.',
          'Enterprise is required when Back-end PrivateLink is enabled.'
        ],
        links: [
          { label: 'Databricks pricing', url: 'https://www.databricks.com/product/pricing' }
        ]
      },
      azure: {
        title: 'Databricks pricing tier',
        overview: 'This project creates an Azure Databricks Premium workspace because the generated topology uses features that are not available in the Standard tier.',
        considerations: [
          'Premium is selected automatically and is the only supported option in this flow.',
          'Back-end Private Link also requires the Premium tier.'
        ],
        links: [
          { label: 'Azure Databricks pricing', url: 'https://azure.microsoft.com/en-us/pricing/details/databricks/' }
        ]
      }
    },
    metastore: {
      aws: {
        title: 'Unity Catalog metastore',
        overview: 'A metastore is the top-level Unity Catalog container for data and AI assets in a region. The workspace must be assigned to one metastore.',
        whenToUse: [
          'Create a new metastore when the account does not already have an appropriate regional metastore.',
          'Attach an existing metastore when governance is already centralized in the selected region.'
        ],
        considerations: [
          'An existing metastore must belong to the same Databricks account and be available for the workspace region.',
          'Creating a metastore requires the account-level permissions used by the generated Terraform project.'
        ],
        links: [
          { label: 'Create a Unity Catalog metastore on AWS', url: 'https://docs.databricks.com/aws/en/data-governance/unity-catalog/create-metastore' }
        ]
      },
      gcp: {
        title: 'Unity Catalog metastore',
        overview: 'A metastore is the top-level Unity Catalog container for data and AI assets in a region. The workspace must be assigned to one metastore.',
        whenToUse: [
          'Create a new metastore when the account does not already have an appropriate regional metastore.',
          'Attach an existing metastore when governance is already centralized in the selected region.'
        ],
        considerations: [
          'An existing metastore must belong to the same Databricks account and be available for the workspace region.',
          'Creating a metastore fails if a Unity Catalog metastore already exists for the region.',
          'Creating a metastore requires the account-level permissions used by the generated Terraform project.'
        ],
        links: [
          { label: 'Create a Unity Catalog metastore on GCP', url: 'https://docs.databricks.com/gcp/en/data-governance/unity-catalog/create-metastore' }
        ]
      },
      azure: {
        title: 'Unity Catalog metastore',
        overview: 'A metastore is the top-level Unity Catalog container for data and AI assets in a region. The standard Azure flow assigns the workspace to a new or existing metastore.',
        whenToUse: [
          'Create a new metastore for an independent regional governance boundary.',
          'Attach an existing metastore to use an established governance boundary.'
        ],
        considerations: [
          'The existing metastore must be in the same region as the workspace.',
          'The Azure Back-end Private Link source can create a new metastore or assign an existing one. When catalog creation is enabled, it also creates the catalog and its storage (see Catalog creation).'
        ],
        links: [
          { label: 'Create a Unity Catalog metastore on Azure', url: 'https://learn.microsoft.com/en-us/azure/databricks/data-governance/unity-catalog/create-metastore' }
        ]
      }
    },
    'catalog-creation': {
      aws: {
        ...CATALOG_CREATION_SHARED,
        overview: 'This option creates a Unity Catalog catalog, storage credential, and external location with the names entered below. Terraform also creates the S3 bucket and IAM role that back them.',
        considerations: [
          'The S3 bucket and IAM role do not need to exist in advance; Terraform creates them and names the bucket from the project prefix.',
          CATALOG_CREATION_METASTORE_PRIVILEGES,
          'The AWS credentials require permission to create the IAM role and policy, attach the policy to the role, and create and configure the S3 bucket.'
        ],
        links: [
          { label: 'Create catalogs', url: 'https://docs.databricks.com/aws/en/catalogs/create-catalog' },
          { label: 'Specify a managed storage location in Unity Catalog', url: 'https://docs.databricks.com/aws/en/connect/unity-catalog/cloud-storage/managed-storage' },
          { label: 'Create a storage credential and external location for S3', url: 'https://docs.databricks.com/aws/en/connect/unity-catalog/cloud-storage/s3/s3-external-location-manual' }
        ]
      },
      azure: {
        ...CATALOG_CREATION_SHARED,
        overview: 'This option creates a Unity Catalog catalog, storage credential, and external location with the names entered below. Terraform also creates the storage account, container, and Databricks access connector that back them.',
        considerations: [
          'The storage account and container do not need to be created in advance; Terraform provisions them as part of the deployment, with hierarchical namespace enabled.',
          'The storage account name must be globally unique and contain 3-24 lowercase letters and numbers.',
          CATALOG_CREATION_METASTORE_PRIVILEGES,
          'Terraform grants the access connector a role on the new storage account, so the Azure identity requires Contributor at subscription scope plus permission to create role assignments, for example Owner or Role Based Access Control Administrator.'
        ],
        links: [
          { label: 'Create catalogs', url: 'https://learn.microsoft.com/en-us/azure/databricks/catalogs/create-catalog' },
          { label: 'Specify a managed storage location in Unity Catalog', url: 'https://learn.microsoft.com/en-us/azure/databricks/connect/unity-catalog/cloud-storage/managed-storage' },
          { label: 'Connect to an ADLS Gen2 external location', url: 'https://learn.microsoft.com/en-us/azure/databricks/connect/unity-catalog/cloud-storage/external-locations-adls' }
        ]
      }
    },
    'network-mode': {
      aws: {
        title: 'New or existing VPC',
        overview: 'Choose whether Terraform creates the complete workspace VPC or connects the workspace to network resources you already manage.',
        whenToUse: [
          'Create a new VPC for an isolated deployment managed entirely by this Terraform project.',
          'Use an existing VPC when networking is centrally managed or must connect to established routes and controls.'
        ],
        considerations: [
          'Existing-VPC mode requires at least two private subnets in different Availability Zones and an existing security group.',
          'When Back-end PrivateLink is enabled with an existing VPC, existing REST API and SCC relay VPC endpoints are also required.'
        ],
        links: [
          { label: 'Customer-managed VPC requirements', url: 'https://docs.databricks.com/aws/en/security/network/classic/customer-managed-vpc' }
        ]
      },
      gcp: {
        title: 'New or existing VPC',
        overview: 'Choose whether Terraform creates a dedicated VPC and subnet or attaches the workspace to a VPC and subnet you already manage.',
        whenToUse: [
          'Create a new VPC for an isolated deployment managed entirely by this Terraform project.',
          'Use an existing VPC when networking is centrally managed, including Shared VPC host projects.'
        ],
        considerations: [
          'Existing-VPC mode requires the VPC name, subnet name, and the GCP project that owns the VPC.',
          'The existing subnet must be in the selected workspace region and should have Private Google Access enabled.',
          'With Back-end Private Service Connect, Terraform still creates a dedicated PSC subnet, endpoints, and private DNS in the selected VPC.'
        ],
        links: [
          { label: 'Customer-managed VPC on GCP', url: 'https://docs.databricks.com/gcp/en/security/network/classic/customer-managed-vpc' }
        ]
      },
      azure: {
        title: 'New or existing VNet',
        overview: 'Choose whether Terraform creates a dedicated VNet or adds the required delegated Databricks subnets to a VNet you already manage.',
        whenToUse: [
          'Create a new VNet for an isolated deployment owned by this project.',
          'Use an existing VNet when connectivity, routing, or security is managed centrally.'
        ],
        considerations: [
          'The calculated subnet CIDRs must be unused in an existing VNet.',
          'The Back-end Private Link flow requires a new dedicated VNet and disables this choice.'
        ],
        links: [
          { label: 'Deploy Azure Databricks in a customer-managed VNet', url: 'https://learn.microsoft.com/en-us/azure/databricks/security/network/classic/vnet-inject' }
        ]
      }
    },
    'nat-gateway': {
      aws: {
        title: 'NAT gateway mode',
        overview: 'A NAT gateway gives nodes in private subnets outbound internet access without accepting unsolicited inbound internet connections.',
        whenToUse: [
          'Single NAT gateway minimizes cost but introduces a shared, cross-zone egress dependency.',
          'One per Availability Zone keeps egress zonally local and improves resilience at higher cost.',
          'No NAT is appropriate only when all required traffic uses private endpoints or controlled routing.'
        ],
        considerations: [
          'No-NAT mode requires Back-end PrivateLink and the required private AWS service endpoints.',
          'PrivateLink does not provide general internet access for workloads.'
        ],
        links: [
          { label: 'AWS NAT gateways', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html' }
        ]
      },
      azure: {
        title: 'NAT gateway mode',
        overview: 'An Azure NAT Gateway provides explicit outbound internet connectivity for workspace subnets through a public IP address.',
        whenToUse: [
          'Deploy a NAT gateway when clusters require general outbound internet access.',
          'Select no NAT only when required egress is covered by service endpoints, Private Link, or routes through a firewall or network virtual appliance.'
        ],
        considerations: [
          'Back-end Private Link secures control-plane communication but does not provide general internet access.',
          'Validate all required package repositories and external services before choosing no NAT.'
        ],
        links: [
          { label: 'Azure NAT Gateway overview', url: 'https://learn.microsoft.com/en-us/azure/nat-gateway/nat-overview' }
        ]
      },
      gcp: {
        title: 'Cloud NAT',
        overview: 'Cloud NAT gives Databricks nodes without public IP addresses outbound internet access while blocking unsolicited inbound connections.',
        whenToUse: [
          'Deploy Cloud NAT when clusters need public package repositories, public data sources, or other internet services.',
          'Choose no Cloud NAT only when an alternate controlled egress path covers every required destination.'
        ],
        considerations: [
          'Back-end Private Service Connect secures control-plane communication but does not provide general internet access.',
          'Private Google Access remains available without Cloud NAT for supported Google APIs and services.',
          'In an existing or Shared VPC, the generated Cloud NAT covers every subnet in the region. Choose no Cloud NAT if the VPC already has a Cloud NAT gateway or another egress path there.'
        ],
        links: [
          { label: 'Cloud NAT overview', url: 'https://cloud.google.com/nat/docs/overview' }
        ]
      }
    },
    'nat-placement': {
      azure: {
        title: 'NAT gateway placement',
        overview: 'Choose whether the NAT gateway and its public IP are regional resources or pinned to one Availability Zone.',
        whenToUse: [
          'Zonal placement keeps NAT egress aligned with a single Availability Zone. Choose it when your network design intentionally keeps the workspace subnets and egress in that zone.',
          'Regional / non-zonal placement is the safer general choice: it avoids pinning egress to one zone and works in regions without Availability Zone support.'
        ],
        considerations: [
          'Zonal placement can simplify locality and reduce cross-zone traffic, but it is tied to one zone and may be less resilient if that zone has an outage.',
          'Regional / non-zonal placement avoids a fixed zone dependency, but traffic may cross zones depending on subnet placement.',
          'The zonal placement is limited to Availability Zone 1 in this deployment; the NAT gateway and public IP use the same placement.'
        ],
        links: [
          { label: 'Azure NAT Gateway overview', url: 'https://learn.microsoft.com/en-us/azure/nat-gateway/nat-overview' },
          { label: 'Azure Availability Zones', url: 'https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview' }
        ]
      }
    },
    'availability-zones': {
      aws: {
        title: 'Availability Zones',
        overview: 'Availability Zones are separate infrastructure locations within an AWS region. Distributing workspace subnets across zones reduces dependence on a single location.',
        considerations: [
          'Select at least two distinct zones in the chosen region.',
          'The selection determines subnet placement and, in per-zone NAT mode, the number of NAT gateways created.',
          'Confirm that your AWS account exposes the selected zones because zone mappings can differ between accounts.'
        ],
        links: [
          { label: 'AWS Regions and Availability Zones', url: 'https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-availability-zones.html' }
        ]
      }
    },
    'subnet-sizing': {
      aws: {
        title: 'Subnet size',
        overview: 'Subnet size determines the address capacity available to Databricks compute in each selected Availability Zone.',
        considerations: [
          'Larger subnets support more concurrent nodes but consume more of the VPC address space.',
          'The calculator reserves the additional subnets required by the selected NAT and PrivateLink topology.',
          'Choose a size that leaves room for growth and does not overlap existing networks.'
        ],
        links: [
          { label: 'Databricks VPC and subnet requirements', url: 'https://docs.databricks.com/aws/en/security/network/classic/customer-managed-vpc' }
        ]
      },
      azure: {
        title: 'Subnet size',
        overview: 'The selected prefix controls the address capacity of the delegated Azure Databricks workspace subnets.',
        considerations: [
          'Azure reserves five addresses in every subnet.',
          'Each cluster node consumes addresses in both the host and container subnets.',
          'Choose non-overlapping CIDRs with enough capacity for expected growth.'
        ],
        links: [
          { label: 'Azure Databricks VNet injection requirements', url: 'https://learn.microsoft.com/en-us/azure/databricks/security/network/classic/vnet-inject' }
        ]
      },
      gcp: {
        title: 'Databricks subnet CIDR',
        overview: 'This CIDR defines the primary IPv4 range of the regional subnet created for Databricks compute in the new VPC.',
        considerations: [
          'Use a private, non-overlapping range that leaves sufficient addresses for expected compute growth.',
          'The generated project also creates the required network, router, and Cloud NAT resources.',
          'Changing the CIDR after deployment can require resource replacement.'
        ],
        links: [
          { label: 'Databricks customer-managed VPC on GCP', url: 'https://docs.databricks.com/gcp/en/security/network/classic/customer-managed-vpc' }
        ]
      }
    },
    'backend-private-link': {
      aws: {
        title: 'Back-end PrivateLink',
        overview: 'Back-end PrivateLink routes classic compute-plane communication to the Databricks control plane through private VPC endpoints instead of public IP addresses.',
        considerations: [
          'The generated topology covers the REST API and secure cluster connectivity relay endpoints.',
          'This is not front-end PrivateLink: users still access the workspace UI through its public URL.',
          'Enterprise tier is required. PrivateLink does not provide general internet egress for clusters.'
        ],
        links: [
          { label: 'AWS PrivateLink for classic compute', url: 'https://docs.databricks.com/aws/en/security/network/classic/privatelink' }
        ]
      },
      azure: {
        title: 'Back-end Private Link',
        overview: 'Back-end Private Link keeps classic compute-plane communication with the Azure Databricks control plane on private connectivity.',
        considerations: [
          'The generated topology configures Back-end and DBFS browser-authentication private endpoints.',
          'This flow does not configure front-end Private Link, so the workspace UI remains publicly accessible.',
          'Premium tier and a new dedicated VNet are required. Private Link does not provide general internet egress.'
        ],
        links: [
          { label: 'Azure Databricks Private Link concepts', url: 'https://learn.microsoft.com/en-us/azure/databricks/security/network/concepts/privatelink-concepts' }
        ]
      },
      gcp: {
        title: 'Back-end Private Service Connect',
        overview: 'Back-end Private Service Connect routes classic compute-plane communication to the Databricks control plane through private endpoints.',
        considerations: [
          'The generated topology creates separate REST API and secure cluster connectivity relay endpoints in the selected region.',
          'You can create a new VPC or reuse an existing VPC and node subnet; Terraform always creates a dedicated PSC subnet for the endpoint IPs.',
          'This does not configure front-end private access, so users continue to access the workspace through its public URL.',
          'A Databricks Premium plan is required. Private Service Connect does not provide general internet egress.'
        ],
        links: [
          { label: 'Private Service Connect for classic compute', url: 'https://docs.databricks.com/gcp/en/security/network/classic/private-service-connect' },
          { label: 'PSC attachment URIs by region', url: 'https://docs.databricks.com/gcp/en/resources/ip-domain-region#psc' }
        ]
      }
    },
    'gcp-service-account': {
      gcp: {
        title: 'Google service account',
        overview: 'The generated Terraform project uses this service account identity with both the Google and Databricks providers.',
        considerations: [
          'The person or automation running Terraform must be able to impersonate this service account.',
          'The caller needs the Service Account Token Creator role, and the service account needs permission to create the project network resources.',
          'Add the service account to the Databricks account and grant the account-level role required to create the workspace.'
        ],
        links: [
          { label: 'Service account impersonation', url: 'https://cloud.google.com/docs/authentication/use-service-account-impersonation' }
        ]
      }
    }
  };

  static getTopic(topicId, provider) {
    const topic = this.topics[topicId];
    if (!topic) return null;
    return topic[provider] || topic.default || null;
  }
}

if (typeof window !== 'undefined') {
  window.HelpContent = HelpContent;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = HelpContent;
}
