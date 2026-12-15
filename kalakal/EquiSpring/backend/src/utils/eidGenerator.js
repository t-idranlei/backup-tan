const { Employee } = require('../models');

class EIDGenerator {
    constructor() {
        this.startingNumber = 3613;
    }

    async generateNextEID() {
        try {
            const employee = await Employee.findOne({
                order: [['eid', 'DESC']],
                attributes: ['eid'],
                paranoid: false
            });

            if (!employee) {
                return String(this.startingNumber);
            }

            const currentMax = parseInt(employee.eid);
            const nextNumber = currentMax + 1;
            return String(nextNumber);
        } catch (error) {
            console.error('EID Generation Error:', error);
            throw new Error('Failed to generate EID');
        }
    }
}

module.exports = new EIDGenerator();