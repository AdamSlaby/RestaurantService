export class RegexPattern {
	public static NAME = '^[a-zA-ZĄąĆćĘęŁłŃńÓóŚśŹźŻż]{3,32}$';
	public static SURNAME = '^[a-zA-ZĄąĆćĘęŁłŃńÓóŚśŹźŻż]{3,32}(-[a-zA-ZĄąĆćĘęŁłŃńÓóŚśŹźŻż]{3,32})?$';
	public static PHONE = '^(?<!\\w)(\\(?(\\+|00)?48\\)?)?[ -]?\\d{3}[ -]?\\d{3}[ -]?\\d{3}(?!\\w)$';
	public static STREET = '^[1-9a-zA-ZĄąĆćĘęŁłŃńÓóŚśŹźŻż -.]{3,57}$';
	public static HOUSE_NR = '^[1-9]\\d*(?:[ -]?(?:[a-zA-Z]+|[0-9]\\d*))?$';
	public static FLAT_NR = '^[1-9]\\d*$';
	public static POSTCODE = '^\\d{2}-\\d{3}$';
	public static PERSON_ID = '^[0-9]{11}$';
	public static ACCOUNT_NR = '^\\d{2}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}[ ]\\d{4}|\\d{26}$';
	public static CITY = '^[a-zA-ZĄąĆćĘęŁłŃńÓóŚśŹźŻż]{3,57}$';
	public static NIP = '^[0-9]{10}$';
}
