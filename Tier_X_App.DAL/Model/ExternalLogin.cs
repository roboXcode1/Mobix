using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Tier_X_App.DAL.Model
{
    // A Google or GitHub account that signs in as a user
    [Table("external_logins")]
    public class ExternalLogin
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public string UserId { get; set; } = string.Empty;

        public ApplicationUser? User { get; set; }

        [Required]
        [MaxLength(20)]
        public string Provider { get; set; } = string.Empty;

        // The provider's own id for the account. Unlike the email, it never changes.
        [Required]
        [MaxLength(200)]
        public string ProviderUserId { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
