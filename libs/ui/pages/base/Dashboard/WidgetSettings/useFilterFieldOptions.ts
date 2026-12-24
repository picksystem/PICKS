import { useMemo } from 'react';
import { useGetConfigurationQuery } from '@serviceops/services';
import { useSharedClients } from '@serviceops/pages/base/Configuration/hooks/useSharedClients';
import { useSharedTicketTypes } from '@serviceops/pages/base/Configuration/hooks/useSharedTicketTypes';
import { useTicketConfig, ITicketConfigOption } from '@serviceops/hooks';

/**
 * Maps a filter row's field ("status", "queue", "client", "priority", …) to
 * the live option list its value picker should offer — status/priority come
 * from the same configuration-driven options every ticket form uses
 * (useTicketConfig); clients from the shared clients list; queues from the
 * Categorization configuration. Static fallbacks keep the pickers usable
 * while the configuration loads.
 */
export const useFilterFieldOptions = () => {
  const { statusOptions, priorityOptions } = useTicketConfig();
  const { options: clientOptions, isLoading: clientsLoading } = useSharedClients();
  const { ticketTypes } = useSharedTicketTypes();
  const { data: configData, isLoading: configLoading } = useGetConfigurationQuery();

  const queueOptions: ITicketConfigOption[] = useMemo(() => {
    const queues = configData?.data?.categorization?.queues ?? [];
    return queues.map((q) => ({ value: q.id, label: q.name }));
  }, [configData]);

  // Ticket types feed the "Ticket Type" filter field's value picker.
  const ticketTypeSelectOptions: ITicketConfigOption[] = useMemo(
    () => ticketTypes.map((t) => ({ value: t.type, label: t.name })),
    [ticketTypes],
  );

  // Client options shaped for the Select component ({ value, label }).
  const clientSelectOptions: ITicketConfigOption[] = useMemo(
    () => clientOptions.map((c) => ({ value: c.clientId, label: c.clientName })),
    [clientOptions],
  );

  const isLoading = configLoading || clientsLoading;

  const optionsForField = (field: string): ITicketConfigOption[] => {
    switch (field) {
      case 'status':
        return statusOptions;
      case 'priority':
        return priorityOptions;
      case 'client':
        return clientSelectOptions;
      case 'queue':
        return queueOptions;
      case 'classification': {
        const categories = configData?.data?.categorization?.businessCategories ?? [];
        return categories.map((c) => ({ value: c.id, label: c.name }));
      }
      case 'product': {
        const applications = configData?.data?.categorization?.applications ?? [];
        return applications.map((a) => ({ value: a.id, label: a.name }));
      }
      case 'ticketType':
        return ticketTypeSelectOptions;
      default:
        // Unknown / free-text fields (e.g. "Client Type") have no live list;
        // the picker falls back to an empty list and stays disabled — the
        // filter row itself still saves the chosen field + operator.
        return [];
    }
  };

  return { optionsForField, isLoading };
};
