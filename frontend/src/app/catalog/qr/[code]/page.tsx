import { CatalogProductView } from "@/components/catalog/catalog-product-view";
import { fetchPublicCatalog } from "@/lib/api-catalog";
import { productDisplayTitle } from "@/lib/product-display";
import { BrandLogo } from "@/components/brand-logo";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type PageProps = {
  params: Promise<{ code: string }>;
};

export default async function PublicCatalogPage({ params }: PageProps) {
  const { code } = await params;
  let data;
  try {
    data = await fetchPublicCatalog(code);
  } catch {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>یافت نشد</CardTitle>
            <CardDescription>این QR معتبر نیست.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!data.linked || !data.product) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background p-4">
        <BrandLogo size={48} />
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>برچسب آمادهٔ اتصال</CardTitle>
            <CardDescription>
              {data.message ?? "هنوز به محصولی وصل نشده است."}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const p = data.product;
  const title = productDisplayTitle(p);

  return (
    <div className="min-h-dvh bg-background px-4 py-8">
      <div className="mx-auto mb-6 flex max-w-md justify-center">
        <BrandLogo size={44} />
      </div>
      <Card className="mx-auto max-w-md overflow-hidden">
        <CardHeader>
          <CardTitle className="text-xl leading-snug">{title}</CardTitle>
          <CardDescription>کاتالوگ محصول — azarboon</CardDescription>
        </CardHeader>
        <CardContent>
          <CatalogProductView product={p} />
        </CardContent>
      </Card>
    </div>
  );
}