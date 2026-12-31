namespace Tier_X_App.BLL.Exceptions
{
    // Why a Google or GitHub login was refused. The code goes into the frontend's address, which has the wording.
    public class ExternalLoginException : AppException
    {
        public const string Cancelled = "cancelled";
        public const string Failed = "failed";
        public const string NotConfigured = "not_configured";
        public const string NoVerifiedEmail = "no_verified_email";
        public const string EmailInUse = "email_in_use";
        public const string AccountDisabled = "account_disabled";
        public const string LinkedToOther = "linked_to_other";
        public const string AlreadyLinked = "already_linked";
        public const string LoginRequired = "login_required";

        public ExternalLoginException(string code) : base($"External login refused: {code}")
        {
            Code = code;
        }

        public string Code { get; }
        public override int StatusCode => 409;
    }
}
