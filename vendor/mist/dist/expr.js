import { entityKind } from './entity.js';
export class Expr {
    expression;
    static [entityKind] = 'MongoExpr';
    constructor(expression) {
        this.expression = expression;
    }
}
export function expr(expression) {
    return new Expr(expression);
}
//# sourceMappingURL=expr.js.map