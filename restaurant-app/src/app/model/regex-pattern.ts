export class RegexPattern {
	/** A first name or a surname: words of letters joined by a hyphen, an apostrophe or a space. */
	public static NAME = "^(?=.{2,33}$)[\\p{L}\\p{M}]+([ '’\\-][\\p{L}\\p{M}]+)*$";
	public static PHONE = '^(?<!\\w)(\\(?(\\+|00)?48\\)?)?[ -]?\\d{3}[ -]?\\d{3}[ -]?\\d{3}(?!\\w)$';
	public static STREET = "^[0-9\\p{L}\\p{M}'. \\-]{3,57}$";
	public static HOUSE_NR = '^[1-9]\\d*(?:[ -]?(?:[a-zA-Z]+|[0-9]\\d*))?$';
	public static FLAT_NR = '^[1-9]\\d*$';
	public static POSTCODE = '^\\d{2}-\\d{3}$';
	public static PERSON_ID = '^[0-9]{11}$';
	public static ACCOUNT_NR = '^\\d{2}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}|\\d{26}$';
	public static CITY = "^(?=.{3,57}$)[\\p{L}\\p{M}]+((\\. |[ '\\-])[\\p{L}\\p{M}]+)*$";
	public static NIP = '^[0-9]{10}$';
}
