/** The signed-in employee, as the backend knows them. */
export interface OwnProfile {
	employeeId: number;
	fullName: string;
	role: string;
	restaurantId: number;
}
