-- AlterTable
ALTER TABLE "nuvemshop_variants" ADD COLUMN     "color" TEXT,
ADD COLUMN     "size" TEXT,
ADD COLUMN     "variantLabel" TEXT;

-- AlterTable
ALTER TABLE "physical_stock_items" ADD COLUMN     "color" TEXT,
ADD COLUMN     "size" TEXT;
