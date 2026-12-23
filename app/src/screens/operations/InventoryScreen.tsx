import React from 'react';
import { View } from 'react-native';
import { inventoryAPI } from '../../api';
import { StatCard } from '../../components/common';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import { money, shortMoney } from '../../utils';

const qty = (i: any) => Number(i.quantityAvailable || 0);

const InventoryScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['inventory'],
      noun: 'Item',
      list: () => inventoryAPI.getAll().then(r => r.data),
      create: v => inventoryAPI.create(v),
      update: (id, v) => inventoryAPI.update(id, v),
      remove: id => inventoryAPI.delete(id),
      fields: [
        { name: 'itemName', label: 'Item', required: true },
        { name: 'category', label: 'Category' },
        { name: 'quantityAvailable', label: 'In stock', type: 'number', required: true },
        { name: 'unit', label: 'Unit' },
        { name: 'price', label: 'Price each ₹', type: 'number' },
        { name: 'gstPercentage', label: 'GST %', type: 'number' },
        { name: 'vendorName', label: 'Bought from' },
        { name: 'vendorContact', label: 'Seller phone', type: 'phone' },
      ],
      defaults: { unit: 'pcs' },
      title: i => i.itemName,
      subtitle: i =>
        [`${qty(i)} ${i.unit || ''}`.trim(), i.category, Number(i.price) > 0 && money(i.price), i.vendorName]
          .filter(Boolean)
          .join(' · '),
      badge: i => (qty(i) <= 0 ? 'Out of stock' : qty(i) < 5 ? 'Low' : undefined),
      filters: [
        { value: 'all', label: 'All' },
        { value: 'low', label: 'Low or finished' },
      ],
      matches: i => qty(i) < 5,
      header: list => (
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
          <StatCard label="Items" value={list.length} />
          <StatCard
            label="Stock value"
            value={shortMoney(list.reduce((n, i) => n + qty(i) * Number(i.price || 0), 0))}
            accent={Colors.success}
          />
        </View>
      ),
    }}
  />
);

export default InventoryScreen;
