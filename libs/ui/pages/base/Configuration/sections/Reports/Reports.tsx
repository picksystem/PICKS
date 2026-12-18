import { Box } from '@serviceops/component';
import { useStyles } from './styles';
import { ConfigurationSection } from '@serviceops/configsection';

const Reports = () => {
  const { classes } = useStyles();

  return (
    <Box className={classes.container}>
      <ConfigurationSection loaderMessage='Loading Reports Configuration...'>
        <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
          Reports configuration will be available soon.
        </Box>
      </ConfigurationSection>
    </Box>
  );
};

export default Reports;
