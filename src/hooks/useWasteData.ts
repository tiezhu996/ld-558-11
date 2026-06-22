import { storeToRefs } from 'pinia';
import { useWasteStore } from '@/stores/wasteStore';

export function useWasteData() {
  const store = useWasteStore();
  const refs = storeToRefs(store);

  return {
    ...refs,
    addStat: store.addStat
  };
}

