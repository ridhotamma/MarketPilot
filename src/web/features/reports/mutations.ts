import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useUiStore } from '~/web/store/uiStore';
import { clearReports, deleteReport } from '~/web/features/reports/api';
import { reportKeys } from '~/web/features/reports/queries';

export function useDeleteReportMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteReport(id),
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: reportKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: reportKeys.list() });
      useUiStore.getState().notify('Report deleted.', 'info');
    },
    onError: (error) => {
      useUiStore.getState().notify(error instanceof Error ? error.message : 'Failed to delete report.', 'error');
    },
  });
}

export function useClearReportsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clearReports,
    onSuccess: (result) => {
      queryClient.removeQueries({ queryKey: reportKeys.details() });
      void queryClient.invalidateQueries({ queryKey: reportKeys.list() });
      useUiStore.getState().notify(`All saved reports were cleared (${result.deleted}).`, 'info');
    },
    onError: (error) => {
      useUiStore.getState().notify(error instanceof Error ? error.message : 'Failed to clear reports.', 'error');
    },
  });
}
