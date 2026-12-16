import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import { displayFont, printHideSx, tokens } from '~/web/app/theme';
import { navigate, useRoute } from '~/web/app/router';
import { useConfigQuery } from '~/web/features/config/queries';
import { useReportsQuery } from '~/web/features/reports/queries';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { computeAiModeInfo } from '~/web/features/settings/mode';
import { useSettingsStore } from '~/web/features/settings/store';

const SIDEBAR_WIDTH = 232;

const NAV_ITEMS = [
  { key: 'home', label: 'New analysis', path: '/', icon: <AddRoundedIcon sx={{ fontSize: 18 }} /> },
  { key: 'history', label: 'History', path: '/history', icon: <HistoryRoundedIcon sx={{ fontSize: 18 }} /> },
  { key: 'sources', label: 'Sources', path: '/sources', icon: <LibraryBooksOutlinedIcon sx={{ fontSize: 18 }} /> },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
  const [mobileOpen, setMobileOpen] = useState(false);
  const route = useRoute();
  const config = useConfigQuery().data!;
  const settings = useSettingsStore((state) => state.settings);
  const setDrawerOpen = useSettingsStore((state) => state.setDrawerOpen);
  const reports = useReportsQuery().data ?? [];
  const pill = computeAiModeInfo(config, settings).pill;
  const dotColor = pill.mode === 'ai' ? tokens.primary : pill.mode === 'local' ? tokens.muted : tokens.ink;

  const go = (path: string, key: string) => {
    if (key === 'home' && (route.name === 'report' || route.name === 'history')) {
      useAnalysisSessionStore.getState().clearBrief();
    }
    navigate(path);
    setMobileOpen(false);
  };

  const sidebar = (
    <Box sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.paper' }}>
      <Button
        onClick={() => go('/', 'home')}
        disableRipple
        sx={{
          p: 0.5,
          mb: 2.5,
          minHeight: 0,
          justifyContent: 'flex-start',
          borderRadius: 1.5,
          color: 'inherit',
          textTransform: 'none',
          '&:hover': { bgcolor: 'transparent' },
        }}
      >
        <Box
          sx={{
            width: 30,
            height: 30,
            borderRadius: 1,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: '#fff',
            mr: 1.1,
            flex: 'none',
          }}
        >
          <ExploreOutlinedIcon sx={{ fontSize: 18 }} />
        </Box>
        <Box
          component="span"
          sx={{ fontFamily: displayFont, fontWeight: 800, fontSize: 18, letterSpacing: '-0.02em', color: 'text.primary' }}
        >
          Market
          <Box component="span" sx={{ color: 'primary.main' }}>
            Pilot
          </Box>
        </Box>
      </Button>

      <Typography variant="overline" color="text.secondary" sx={{ px: 1.25, mb: 0.75, fontSize: '0.6rem' }}>
        Workspace
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {NAV_ITEMS.map((item) => {
          const active = route.name === item.key;
          return (
            <Button
              key={item.key}
              onClick={() => go(item.path, item.key)}
              startIcon={item.icon}
              sx={{
                width: '100%',
                justifyContent: 'flex-start',
                textTransform: 'none',
                minHeight: 38,
                px: 1.25,
                py: 0.75,
                borderRadius: 2,
                fontWeight: 700,
                fontSize: 13,
                color: active ? 'primary.main' : 'text.primary',
                bgcolor: active ? 'primary.light' : 'transparent',
                '& .MuiButton-startIcon': { mr: 1.1, color: active ? 'primary.main' : 'text.secondary' },
                '&:hover': { bgcolor: active ? 'primary.light' : tokens.surfaceSoft },
              }}
            >
              {item.label}
              {item.key === 'history' && reports.length > 0 ? (
                <Box
                  component="span"
                  sx={{
                    ml: 'auto',
                    px: 0.75,
                    py: 0.1,
                    borderRadius: 1,
                    fontSize: 10.5,
                    fontWeight: 800,
                    bgcolor: active ? 'primary.main' : tokens.tagFill,
                    color: active ? '#fff' : 'text.secondary',
                  }}
                >
                  {reports.length}
                </Box>
              ) : null}
            </Button>
          );
        })}
      </Box>

      <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Button
          onClick={() => setDrawerOpen(true)}
          aria-label={`AI provider: ${pill.label}`}
          sx={{
            justifyContent: 'flex-start',
            textTransform: 'none',
            gap: 1,
            width: '100%',
            px: 1.25,
            py: 1,
            minHeight: 44,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: tokens.surfaceSoft,
            color: 'text.primary',
            '&:hover': { bgcolor: 'primary.light' },
          }}
        >
          <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: dotColor, flex: 'none' }} />
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0, flex: 1 }}>
            <Typography
              variant="caption"
              sx={{
                fontFamily: displayFont,
                fontWeight: 700,
                fontSize: 11.5,
                color: 'text.primary',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              {pill.label}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10, lineHeight: 1.2 }}>
              AI settings
            </Typography>
          </Box>
          <SettingsOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary', flex: 'none' }} />
        </Button>
        <Typography variant="caption" color="text.secondary" sx={{ px: 0.5, fontSize: 10.5 }}>
          Local-first · free data
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', bgcolor: 'background.default' }}>
      {isMobile ? (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ '& .MuiDrawer-paper': { width: 264, boxSizing: 'border-box', borderRight: '1px solid', borderColor: 'divider' } }}
        >
          {sidebar}
        </Drawer>
      ) : (
        <Drawer
          variant="permanent"
          sx={{
            width: SIDEBAR_WIDTH,
            flexShrink: 0,
            '& .MuiDrawer-paper': {
              width: SIDEBAR_WIDTH,
              boxSizing: 'border-box',
              borderRight: '1px solid',
              borderColor: 'divider',
            },
          }}
        >
          {sidebar}
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          sx={{
            bgcolor: 'background.paper',
            color: 'text.primary',
            backgroundImage: 'none',
            borderBottom: '1px solid',
            borderColor: 'divider',
            boxShadow: 'none',
            ...printHideSx,
          }}
        >
          <Toolbar
            disableGutters
            sx={{
              minHeight: 56,
              px: { xs: 2, sm: 3, lg: 4 },
              gap: 1.5,
            }}
          >
            {isMobile ? (
              <>
                <IconButton
                  edge="start"
                  aria-label="Open navigation"
                  onClick={() => setMobileOpen(true)}
                  sx={{ ml: -1, color: 'text.primary' }}
                >
                  <MenuRoundedIcon />
                </IconButton>
                <Typography
                  sx={{ fontFamily: displayFont, fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em', color: 'text.primary' }}
                >
                  Market
                  <Box component="span" sx={{ color: 'primary.main' }}>
                    Pilot
                  </Box>
                </Typography>
              </>
            ) : null}
            <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip
                size="small"
                variant="outlined"
                label={config.offline ? 'Offline' : 'Local-first'}
                sx={{ display: { xs: 'none', sm: 'inline-flex' }, height: 24, fontSize: '0.62rem', color: 'text.secondary' }}
              />
              <Tooltip title={pill.title}>
                <IconButton
                  onClick={() => setDrawerOpen(true)}
                  aria-label="AI settings"
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: 1.5,
                    border: '1px solid',
                    borderColor: 'divider',
                    color: 'primary.main',
                    '&:hover': { bgcolor: 'primary.light' },
                  }}
                >
                  {pill.mode === 'ai' ? (
                    <AutoAwesomeRoundedIcon sx={{ fontSize: 17 }} />
                  ) : (
                    <SmartToyOutlinedIcon sx={{ fontSize: 17 }} />
                  )}
                </IconButton>
              </Tooltip>
            </Box>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          {children}
        </Box>

        <Box
          component="footer"
          sx={{
            px: { xs: 2, sm: 3, lg: 4 },
            py: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
            ...printHideSx,
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
            MarketPilot · Estimates are planning assumptions that need field validation — not financial advice.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
