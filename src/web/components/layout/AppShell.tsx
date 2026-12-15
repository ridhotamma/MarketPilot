import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import {
  AppBar,
  Badge,
  Box,
  Button,
  Container,
  IconButton,
  Toolbar,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { ReactNode } from 'react';
import { useAppStore } from '~/web/store/appStore';
import { useSettingsStore } from '~/web/store/settingsStore';
import { useReportsStore } from '~/web/store/reportsStore';
import { useAnalysisStore } from '~/web/store/analysisStore';
import { computeAiModeInfo } from '~/web/lib/mode';
import { navigate, useRoute } from '~/web/router';
import { Typography } from '~/web/components/common/primitives';

const NAV_ITEMS = [
  { key: 'home', label: 'New analysis', path: '/', icon: <AddRoundedIcon sx={{ fontSize: 18 }} /> },
  { key: 'history', label: 'History', path: '/history', icon: <HistoryRoundedIcon sx={{ fontSize: 18 }} /> },
  { key: 'sources', label: 'Sources', path: '/sources', icon: <LibraryBooksOutlinedIcon sx={{ fontSize: 18 }} /> },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const route = useRoute();
  const config = useAppStore((state) => state.config);
  const settings = useSettingsStore((state) => state.settings);
  const historyCount = useReportsStore((state) => state.reports.length);
  const setDrawerOpen = useSettingsStore((state) => state.setDrawerOpen);

  const modeInfo = config ? computeAiModeInfo(config, settings) : null;
  const pill = modeInfo?.pill ?? { label: 'Local engine', mode: 'local' as const, title: 'Local engine' };
  const dotColor = pill.mode === 'ai' ? '#8FE3AB' : pill.mode === 'local' ? '#F2C56B' : '#FF9A76';

  const go = (path: string, key: string) => {
    if (key === 'home' && (route.name === 'report' || route.name === 'history')) {
      useAnalysisStore.setState({ lastBrief: null });
    }
    navigate(path);
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar
        position="sticky"
        sx={{
          bgcolor: '#0C2B21',
          backgroundImage: 'linear-gradient(180deg, #0F3226 0%, #0C2B21 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          color: '#F8F2E5',
          boxShadow: '0 10px 30px -20px rgba(12,43,33,0.8)',
        }}
        className="no-print"
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ minHeight: { xs: 58, md: 66 }, gap: 1.5 }}>
            <Button
              onClick={() => go('/', 'home')}
              sx={{ color: 'inherit', p: 0, minWidth: 0, borderRadius: 3, textAlign: 'left', '&:hover': { bgcolor: 'transparent' } }}
              disableRipple
            >
              <Box sx={{ width: 38, height: 38, borderRadius: '12px', display: 'grid', placeItems: 'center', background: 'linear-gradient(145deg, #F08A4B, #E25C27)', color: '#fff', mr: 1.25, boxShadow: '0 8px 18px -10px rgba(226,92,39,0.9)' }}>
                <ExploreOutlinedIcon sx={{ fontSize: 22 }} />
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.1 }}>
                <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontWeight: 600, fontSize: 21, letterSpacing: '-0.01em', color: '#FFFDF7' }}>
                  PasarPilot
                </Typography>
                {!isMobile ? (
                  <Typography sx={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.13em', textTransform: 'uppercase', color: 'rgba(248,242,229,0.55)' }}>
                    Local market research copilot
                  </Typography>
                ) : null}
              </Box>
            </Button>

            {!isMobile ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 2 }}>
                {NAV_ITEMS.map((item) => {
                  const active = route.name === item.key;
                  return (
                    <Button
                      key={item.key}
                      size="small"
                      startIcon={item.icon}
                      onClick={() => go(item.path, item.key)}
                      sx={{
                        color: active ? '#FFFDF7' : 'rgba(248,242,229,0.75)',
                        bgcolor: active ? 'rgba(255,255,255,0.13)' : 'transparent',
                        px: 1.5,
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', color: '#fff' },
                      }}
                    >
                      {item.label}
                      {item.key === 'history' && historyCount > 0 ? (
                        <Badge
                          badgeContent={historyCount}
                          sx={{ ml: 1, '& .MuiBadge-badge': { bgcolor: '#E9A93A', color: '#0C2B21', fontWeight: 800, position: 'static', transform: 'none' } }}
                        />
                      ) : null}
                    </Button>
                  );
                })}
              </Box>
            ) : null}

            <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Tooltip title={pill.title}>
                <Button
                  size="small"
                  onClick={() => setDrawerOpen(true)}
                  sx={{
                    color: '#F8F2E5',
                    border: '1px solid rgba(255,255,255,0.22)',
                    bgcolor: 'rgba(255,255,255,0.06)',
                    px: { xs: 1, sm: 1.25 },
                    minWidth: 0,
                    maxWidth: { xs: 44, sm: 230 },
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.13)', borderColor: 'rgba(255,255,255,0.4)' },
                  }}
                >
                  <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: dotColor, mr: { xs: 0, sm: 0.8 }, boxShadow: `0 0 0 3px ${dotColor}33`, flex: 'none' }} />
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline-flex' }, alignItems: 'center', gap: 0.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>
                    {pill.mode === 'ai' ? <AutoAwesomeRoundedIcon sx={{ fontSize: 14 }} /> : <SmartToyOutlinedIcon sx={{ fontSize: 14 }} />}
                    {pill.label}
                  </Box>
                  {isMobile ? <SmartToyOutlinedIcon sx={{ fontSize: 16 }} /> : null}
                </Button>
              </Tooltip>
              <Tooltip title="AI settings">
                <IconButton onClick={() => setDrawerOpen(true)} sx={{ color: '#F8F2E5', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '11px', width: 36, height: 36, '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' } }} aria-label="AI settings">
                  <SettingsOutlinedIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Toolbar>

          {isMobile ? (
            <Box sx={{ display: 'flex', gap: 0.5, pb: 1, mx: -0.75 }}>
              {NAV_ITEMS.map((item) => {
                const active = route.name === item.key;
                return (
                  <Button
                    key={item.key}
                    size="small"
                    startIcon={item.icon}
                    onClick={() => go(item.path, item.key)}
                    sx={{
                      flex: 1,
                      color: active ? '#FFFDF7' : 'rgba(248,242,229,0.72)',
                      bgcolor: active ? 'rgba(255,255,255,0.13)' : 'transparent',
                      fontSize: 12,
                    }}
                  >
                    {item.label}
                    {item.key === 'history' && historyCount > 0 ? ` (${historyCount})` : ''}
                  </Button>
                );
              })}
            </Box>
          ) : null}
        </Container>
      </AppBar>

      <Box component="main" sx={{ flex: 1 }}>
        {children}
      </Box>

      <Box component="footer" className="no-print" sx={{ borderTop: '1px solid', borderColor: 'divider', bgcolor: 'rgba(237,229,211,0.5)', py: 3, mt: 4 }}>
        <Container maxWidth="lg" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box sx={{ width: 30, height: 30, borderRadius: '10px', display: 'grid', placeItems: 'center', background: 'linear-gradient(145deg, #F08A4B, #E25C27)', color: '#fff' }}>
              <ExploreOutlinedIcon sx={{ fontSize: 17 }} />
            </Box>
            <Box>
              <Typography sx={{ fontFamily: "'Fraunces Variable', Georgia, serif", fontWeight: 600, fontSize: 16, lineHeight: 1.2 }}>PasarPilot</Typography>
              <Typography variant="caption" color="text.secondary">Business research for local founders · free data, any AI provider.</Typography>
            </Box>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 520 }}>
            Cost, price, and demand estimates are planning assumptions that need field validation — not financial advice or a profit guarantee.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
