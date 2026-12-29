import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Customer } from './schemas/customer.schema';

const SEED: Array<{
  name: string;
  phone?: string;
  company?: string;
  city?: string;
  notes?: string;
}> = [
  {
    name: 'امیر حسینی',
    phone: '09121234567',
    company: 'ساختمانی رضا',
    city: 'تبریز',
  },
  {
    name: 'مهدی علوی',
    phone: '09129876543',
    company: 'ساختمانی رضا',
    city: 'تبریز',
  },
  {
    name: 'پریسا محمدی',
    phone: '09351234567',
    city: 'مراغه',
    notes: 'هماهنگی نصب با آقای حسینی',
  },
  {
    name: 'رضا کریمی',
    phone: '09131112233',
    company: 'دل‌دل',
    city: 'تهران',
  },
  {
    name: 'سارا نوری',
    phone: '02144556677',
    company: 'دل‌دل',
    city: 'تهران',
  },
  {
    name: 'علی اکبری',
    phone: '09361113344',
    city: 'ارومیه',
  },
  {
    name: 'حسین رحیمی',
    phone: '09141223344',
    city: 'تبریز',
  },
  {
    name: 'فاطمه زارعی',
    phone: '09381234567',
    company: 'نمایشگاه در بهشت',
    city: 'تبریز',
  },
];

@Injectable()
export class CustomersSeedService implements OnModuleInit {
  private readonly logger = new Logger(CustomersSeedService.name);

  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
  ) {}

  async onModuleInit() {
    const count = await this.customerModel.countDocuments().exec();
    if (count > 0) return;
    await this.customerModel.insertMany(SEED);
    this.logger.log(`Seeded ${SEED.length} sample customers`);
  }
}