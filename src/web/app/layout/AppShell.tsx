import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { Box, Button, Drawer, IconButton, Tooltip, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { printHideSx, tokens } from '~/web/app/theme';
import { navigate, useRoute } from '~/web/app/router';
import { useConfigQuery } from '~/web/features/config/queries';
import { useReportsQuery } from '~/web/features/reports/queries';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { computeAiModeInfo } from '~/web/features/settings/mode';
import { useSettingsStore } from '~/web/features/settings/store';

const SIDEBAR_WIDTH = 216;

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
  const dotColor = pill.mode === 'ai' ? tokens.primary : pill.mode === 'local' ? tokens.muted : tokens.warning;

  const go = (path: string, key: string) => {
    if (key === 'home' && (route.name === 'report' || route.name === 'history')) {
      useAnalysisSessionStore.getState().clearBrief();
    }
    navigate(path);
    setMobileOpen(false);
  };

  const sidebar = (
    <Box sx={{ p: 1.5, height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'transparent' }}>
      <Button
        onClick={() => go('/', 'home')}
        disableRipple
        sx={{
          p: 0.5,
          mb: 2,
          minHeight: 0,
          justifyContent: 'flex-start',
          color: 'inherit',
          '&:hover': { bgcolor: 'transparent' },
        }}
      >
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: 1.25,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: '#fff',
            mr: 1,
            flex: 'none',
          }}
        >
          <ExploreOutlinedIcon sx={{ fontSize: 17 }} />
        </Box>
        <Typography component="span" sx={{ fontWeight: 650, fontSize: '1rem', letterSpacing: '-0.02em', color: 'text.primary' }}>
          MarketPilot
        </Typography>
      </Button>

      <Box component="nav" sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
        {NAV_ITEMS.map((item) => {
          const active = route.name === item.key;
          return (
            <Button
              key={item.key}
              onClick={() => go(item.path, item.key)}
              startIcon={item.icon}
              aria-current={active ? 'page' : undefined}
              sx={{
                width: '100%',
                justifyContent: 'flex-start',
                minHeight: 36,
                px: 1.25,
                py: 0.75,
                borderRadius: 1.5,
                fontWeight: active ? 600 : 500,
                fontSize: '0.86rem',
                color: active ? tokens.primaryDeep : 'text.secondary',
                bgcolor: active ? tokens.primaryLight : 'transparent',
                '& .MuiButton-startIcon': {
                  mr: 1.1,
                  color: active ? tokens.primaryDeep : 'text.secondary',
                },
                '&:hover': {
                  bgcolor: active ? tokens.primaryLight : 'rgba(0,0,0,0.04)',
                  color: active ? tokens.primaryDeep : 'text.primary',
                },
              }}
            >
              {item.label}
              {item.key === 'history' && reports.length > 0 ? (
                <Box
                  component="span"
                  sx={{
                    ml: 'auto',
                    fontSize: '0.72rem',
                    fontWeight: 500,
                    color: active ? tokens.primaryDeep : 'text.disabled',
                  }}
                >
                  {reports.length}
                </Box>
              ) : null}
            </Button>
          );
        })}
      </Box>

      <Box sx={{ mt: 'auto' }}>
        <Tooltip title={pill.title}>
          <Button
            onClick={() => setDrawerOpen(true)}
            aria-label="AI settings"
            startIcon={
              <Box
                component="span"
                sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: dotColor, display: 'inline-block' }}
              />
            }
            endIcon={<SettingsOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />}
            sx={{
              width: '100%',
              justifyContent: 'flex-start',
              color: 'text.secondary',
              fontWeight: 500,
              fontSize: '0.78rem',
              px: 1.25,
              py: 0.75,
              '& .MuiButton-startIcon': { mr: 1 },
              '& .MuiButton-endIcon': { ml: 'auto' },
              '&:hover': { bgcolor: 'rgba(0,0,0,0.04)', color: 'text.primary' },
            }}
          >
            <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {pill.label}
            </Box>
          </Button>
        </Tooltip>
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
          sx={{
            '& .MuiDrawer-paper': {
              width: 240,
              boxSizing: 'border-box',
              bgcolor: 'background.default',
              borderRight: '1px solid',
              borderColor: 'divider',
            },
          }}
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
              bgcolor: 'background.default',
              borderRight: '1px solid',
              borderColor: 'divider',
            },
          }}
        >
          {sidebar}
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {isMobile ? (
          <Box
            component="header"
            sx={{
              position: 'sticky',
              top: 0,
              zIndex: 20,
              height: 52,
              px: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              borderBottom: '1px solid',
              borderColor: 'divider',
              bgcolor: 'rgba(246,245,244,0.94)',
              backdropFilter: 'blur(8px)',
              ...printHideSx,
            }}
          >
            <IconButton size="small" aria-label="Open navigation" onClick={() => setMobileOpen(true)} sx={{ ml: -0.75 }}>
              <MenuRoundedIcon sx={{ fontSize: 22 }} />
            </IconButton>
            <Typography sx={{ fontWeight: 650, fontSize: '0.98rem', letterSpacing: '-0.02em', color: 'text.primary' }}>
              MarketPilot
            </Typography>
            <Tooltip title={pill.title}>
              <IconButton
                size="small"
                onClick={() => setDrawerOpen(true)}
                aria-label="AI settings"
                sx={{ ml: 'auto', color: 'text.secondary' }}
              >
                <SettingsOutlinedIcon sx={{ fontSize: 19 }} />
              </IconButton>
            </Tooltip>
          </Box>
        ) : null}

        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
