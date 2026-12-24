import { Box } from '@mui/material';
import { ConfigurationSection } from '@serviceops/configsection';
import { useStyles } from '../../styles';
import type { ReportConfig } from './types';

const REPORTS_CONFIG: ReportConfig[] = [
  {
    id: 'ticket-reports',
    label: 'Ticket Reports',
    description: 'Configure ticket report templates and schedules',
  },
  {
    id: 'resource-reports',
    label: 'Resource Reports',
    description: 'Configure resource utilization and availability reports',
  },
  {
    id: 'sla-reports',
    label: 'SLA Reports',
    description: 'Configure SLA compliance and breach reports',
  },
  {
    id: 'financial-reports',
    label: 'Financial Reports',
    description: 'Configure billing, expense, and timesheet financial reports',
  },
];

interface ReportsSectionProps {
  loaderMessage?: string;
}

const ReportsSection = ({
  loaderMessage = 'Loading Reports Configuration...',
}: ReportsSectionProps) => {
  const { classes } = useStyles();

  return (
    <Box className={classes.container}>
      <ConfigurationSection loaderMessage={loaderMessage}>
        {REPORTS_CONFIG.map((report) => (
          <Box key={report.id} sx={{ mb: 3 }}>
            <Box sx={{ fontWeight: 600, mb: 0.5, fontSize: '0.95rem' }}>{report.label}</Box>
            {report.description && (
              <Box sx={{ color: 'text.secondary', fontSize: '0.82rem', mb: 1 }}>
                {report.description}
              </Box>
            )}
          </Box>
        ))}
      </ConfigurationSection>
    </Box>
  );
};

export default ReportsSection;
export { REPORTS_CONFIG };
