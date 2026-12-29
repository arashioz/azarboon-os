import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Customer, CustomerDocument } from './schemas/customer.schema';

export type CustomerPublic = {
  id: string;
  name: string;
  phone: string | null;
  company: string | null;
  city: string | null;
  notes: string | null;
  categoryKey: string;
  categoryLabel: string;
};

export type CustomerCategoryGroup = {
  key: string;
  label: string;
  kind: 'company' | 'letter';
  customers: CustomerPublic[];
};

@Injectable()
export class CustomersService {
  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
  ) {}

  categoryFor(doc: CustomerDocument): { key: string; label: string; kind: 'company' | 'letter' } {
    const company = doc.company?.trim();
    if (company) {
      return {
        key: `company:${company}`,
        label: company,
        kind: 'company',
      };
    }
    const letter = doc.name.trim().charAt(0) || '#';
    return {
      key: `letter:${letter}`,
      label: `حرف «${letter}»`,
      kind: 'letter',
    };
  }

  toPublic(doc: CustomerDocument): CustomerPublic {
    const cat = this.categoryFor(doc);
    return {
      id: doc.id,
      name: doc.name,
      phone: doc.phone ?? null,
      company: doc.company ?? null,
      city: doc.city ?? null,
      notes: doc.notes ?? null,
      categoryKey: cat.key,
      categoryLabel: cat.label,
    };
  }

  async listGrouped(): Promise<{
    categories: CustomerCategoryGroup[];
    total: number;
  }> {
    const docs = await this.customerModel
      .find()
      .sort({ name: 1 })
      .limit(500)
      .exec();

    const map = new Map<string, CustomerCategoryGroup>();

    for (const doc of docs) {
      const cat = this.categoryFor(doc);
      let group = map.get(cat.key);
      if (!group) {
        group = {
          key: cat.key,
          label: cat.label,
          kind: cat.kind,
          customers: [],
        };
        map.set(cat.key, group);
      }
      group.customers.push(this.toPublic(doc));
    }

    const categories = [...map.values()].sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'company' ? -1 : 1;
      return a.label.localeCompare(b.label, 'fa');
    });

    return { categories, total: docs.length };
  }
}