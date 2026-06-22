<template>
  <section class="quick-entry">
    <h2>绿色行为快捷录入</h2>
    <div class="tab-bar">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        :class="['tab-btn', { active: activeTab === tab.key }]"
        @click="activeTab = tab.key"
      >{{ tab.label }}</button>
    </div>

    <form class="entry-form" @submit.prevent="handleSubmit">
      <template v-if="activeTab === 'carbon'">
        <label>分类
          <select v-model="form.carbon.category">
            <option v-for="c in carbonCategories" :key="c" :value="c">{{ carbonCategoryLabel[c] }}</option>
          </select>
        </label>
        <label>数值（{{ form.carbon.unit }}）
          <input v-model.number="form.carbon.value" type="number" min="0" step="0.1" />
        </label>
        <label>来源
          <input v-model="form.carbon.source" />
        </label>
      </template>

      <template v-if="activeTab === 'recycling'">
        <label>物品
          <select v-model="form.recycling.item">
            <option v-for="it in recyclingItems" :key="it" :value="it">{{ it }}</option>
          </select>
        </label>
        <label>重量(kg)
          <input v-model.number="form.recycling.weight" type="number" min="0" step="0.1" />
        </label>
        <label>兑换
          <select v-model="form.recycling.exchangeItem">
            <option v-for="ex in exchangeItems" :key="ex" :value="ex">{{ ex }}</option>
          </select>
        </label>
      </template>

      <template v-if="activeTab === 'waste'">
        <label>分类
          <select v-model="form.waste.category">
            <option v-for="w in wasteTypes" :key="w" :value="w">{{ wasteTypeLabel[w] }}</option>
          </select>
        </label>
        <label>重量(kg)
          <input v-model.number="form.waste.weight" type="number" min="0" step="0.1" />
        </label>
        <label>投放点
          <input v-model="form.waste.location" />
        </label>
      </template>

      <template v-if="activeTab === 'charity'">
        <label>项目
          <select v-model="form.charity.projectId">
            <option v-for="p in charityProjects" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </label>
        <label>金额(元)
          <input v-model.number="form.charity.amount" type="number" min="1" step="1" />
        </label>
      </template>

      <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
      <button type="submit" class="submit-btn">提交</button>
    </form>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import {
  CarbonCategory,
  CarbonCategoryLabel,
  WasteType,
  WasteTypeLabel
} from '@/constants/enums';
import { CarbonFactors } from '@/constants/carbon-factors';
import { useCarbonData } from '@/hooks/useCarbonData';
import { useRecyclingData } from '@/hooks/useRecyclingData';
import { useWasteData } from '@/hooks/useWasteData';
import { useCharityData } from '@/hooks/useCharityData';

type TabKey = 'carbon' | 'recycling' | 'waste' | 'charity';

const tabs: { key: TabKey; label: string }[] = [
  { key: 'carbon', label: '碳足迹' },
  { key: 'recycling', label: '回收' },
  { key: 'waste', label: '垃圾分类' },
  { key: 'charity', label: '公益捐赠' }
];

const carbonCategories = Object.values(CarbonCategory);
const carbonCategoryLabel = CarbonCategoryLabel;
const wasteTypes = Object.values(WasteType);
const wasteTypeLabel = WasteTypeLabel;
const recyclingItems = ['纸箱', '塑料瓶', '旧衣物', '金属罐', '玻璃瓶', '小家电'];
const exchangeItems = ['地铁券', '环保袋', '绿植券', '公益捐赠', '社区咖啡'];

const activeTab = ref<TabKey>('carbon');
const errorMsg = ref('');

const { addFootprint } = useCarbonData();
const { exchange } = useRecyclingData();
const { addStat } = useWasteData();
const { projects, donate } = useCharityData();
const charityProjects = projects;

const form = reactive({
  carbon: {
    category: CarbonCategory.TRANSPORT as CarbonCategory,
    value: null as number | null,
    source: '',
    unit: 'kgCO2e'
  },
  recycling: {
    item: '纸箱',
    weight: null as number | null,
    exchangeItem: '地铁券'
  },
  waste: {
    category: WasteType.RECYCLABLE as WasteType,
    weight: null as number | null,
    location: ''
  },
  charity: {
    projectId: '',
    amount: null as number | null
  }
});

function handleSubmit(): void {
  errorMsg.value = '';

  if (activeTab.value === 'carbon') {
    if (!form.carbon.value || form.carbon.value <= 0) {
      errorMsg.value = '请输入有效数值';
      return;
    }
    const factor = CarbonFactors[form.carbon.category];
    const amount = Number((form.carbon.value * factor).toFixed(2));
    addFootprint({
      id: `cf-${Date.now()}`,
      userId: 'U100',
      category: form.carbon.category,
      amount,
      unit: form.carbon.unit,
      date: new Date().toISOString().slice(0, 10),
      source: form.carbon.source || '手动录入'
    });
    form.carbon.value = null;
    form.carbon.source = '';
  }

  if (activeTab.value === 'recycling') {
    if (!form.recycling.weight || form.recycling.weight <= 0) {
      errorMsg.value = '请输入有效重量';
      return;
    }
    const weight = form.recycling.weight;
    exchange({
      userId: 'U100',
      item: form.recycling.item,
      weight,
      points: Math.round(weight * 18),
      redeemedAt: new Date().toISOString().slice(0, 10),
      exchangeItem: form.recycling.exchangeItem
    });
    form.recycling.weight = null;
  }

  if (activeTab.value === 'waste') {
    if (!form.waste.weight || form.waste.weight <= 0) {
      errorMsg.value = '请输入有效重量';
      return;
    }
    if (!form.waste.location.trim()) {
      errorMsg.value = '请输入投放点';
      return;
    }
    addStat({
      date: new Date().toISOString().slice(0, 10),
      category: form.waste.category,
      weight: form.waste.weight,
      location: form.waste.location,
      collectorId: 'U100'
    });
    form.waste.weight = null;
    form.waste.location = '';
  }

  if (activeTab.value === 'charity') {
    if (!form.charity.projectId) {
      errorMsg.value = '请选择项目';
      return;
    }
    if (!form.charity.amount || form.charity.amount <= 0) {
      errorMsg.value = '请输入有效金额';
      return;
    }
    donate(form.charity.projectId, form.charity.amount, 'U100');
    form.charity.amount = null;
  }
}
</script>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.quick-entry {
  padding: 1rem;
  border: 1px solid rgba(133, 221, 160, 0.2);
  background: var(--panel);
  box-shadow: inset 0 0 40px rgba(125, 216, 125, 0.04);

  h2 {
    margin: 0 0 0.8rem;
    color: var(--text);
    font-size: 1.05rem;
    font-weight: 700;
  }
}

.tab-bar {
  display: flex;
  gap: 0.4rem;
  margin-bottom: 0.8rem;
}

.tab-btn {
  padding: 0.45rem 0.9rem;
  border: 1px solid rgba(185, 215, 193, 0.28);
  background: rgba(218, 246, 213, 0.07);
  color: var(--muted);
  cursor: pointer;
  font-size: 0.85rem;

  &.active {
    background: rgba(125, 216, 125, 0.18);
    border-color: $accent;
    color: $accent;
  }
}

.entry-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem 1rem;

  label {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    font-size: 0.82rem;
    color: var(--muted);
  }

  select,
  input {
    padding: 0.42rem 0.55rem;
    border: 1px solid rgba(185, 215, 193, 0.28);
    background: rgba(218, 246, 213, 0.06);
    color: var(--text);
    font-size: 0.88rem;
    outline: none;

    &:focus {
      border-color: $accent;
    }
  }

  select option {
    background: $bg;
    color: var(--text);
  }
}

.error {
  grid-column: 1 / -1;
  margin: 0;
  color: #f56c6c;
  font-size: 0.82rem;
}

.submit-btn {
  grid-column: 1 / -1;
  padding: 0.55rem 0;
  border: 1px solid $accent;
  background: rgba(125, 216, 125, 0.15);
  color: $accent;
  cursor: pointer;
  font-size: 0.92rem;
  font-weight: 700;

  &:hover {
    background: rgba(125, 216, 125, 0.28);
  }
}
</style>
