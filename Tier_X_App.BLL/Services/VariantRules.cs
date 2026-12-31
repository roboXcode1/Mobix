using Tier_X_App.BLL.DTOs;
using Tier_X_App.BLL.Exceptions;
using Tier_X_App.DAL.Model;

namespace Tier_X_App.BLL.Services
{
    internal static class VariantRules
    {
        // Checks the fields and copies them onto the variant
        public static void Apply(ProductVariant variant, ProductVariantFieldsDto? dto)
        {
            // A JSON list can hold null
            if (dto == null)
                throw new BadRequestException("A variant cannot be empty");
            if (string.IsNullOrWhiteSpace(dto.SKU))
                throw new BadRequestException("SKU is required");
            if (string.IsNullOrWhiteSpace(dto.Color))
                throw new BadRequestException("Color is required");

            var price = decimal.Round(dto.Price, 2);
            if (price <= 0)
                throw new BadRequestException("Price must be greater than zero");
            if (price > BusinessLimits.MaxPrice)
                throw new BadRequestException($"Price cannot be more than {BusinessLimits.MaxPrice}");

            variant.SKU = dto.SKU.Trim();
            variant.Color = dto.Color.Trim();
            variant.RAM = string.IsNullOrWhiteSpace(dto.RAM) ? null : dto.RAM.Trim();
            variant.Storage = string.IsNullOrWhiteSpace(dto.Storage) ? null : dto.Storage.Trim();
            variant.Price = price;
        }
    }
}
