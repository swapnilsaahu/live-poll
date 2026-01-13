interface Option {
    id: number,
    option: string,
    count: number
}
export class Poll {
    id: string;
    question: string;
    author: string;
    users: Map<string, boolean> = new Map();
    options: Option[] = [];

    constructor(id: string, question: string, author: string) {
        this.id = id;
        this.question = question;
        this.author = author;
        this.users.set(author, false);
    }

    addOption(option: string): void {
        let len = this.options.length;
        this.options.push({ id: len++, option: option, count: 0 });
    }

    addUser(userId: string): number {
        const userExists = this.users.has(userId);
        if (userExists) {
            console.log("User already exists");
            return -1;
        }
        this.users.set(userId, false);
        return 0;
    }
    addVote(optionId: number, userId: string): boolean {

        const userExists = this.users.has(userId);
        if (userExists) {
            const voted = this.users.get(userId);
            if (voted === true) {
                console.log("already voted");
                return false;
            }
            else {
                //check if valid option
                const validOption = this.options.find((oId) => oId.id === optionId);
                if (!validOption) {
                    console.log("invalid option");
                    return false;
                }
                else {
                    //add vote
                    this.options.forEach((x) => {
                        if (x.id === validOption.id) {
                            x.count++;
                        }
                    })
                    //user voted false -> true
                    this.users.set(userId, true);
                }
            }
        }
        return true;
    }
}
