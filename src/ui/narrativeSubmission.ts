/** Exclusión mutua únicamente de presentación; el recibo del anfitrión sigue siendo la autoridad. */
export class NarrativeSubmission {
  private attempt?: {instance:string;option:string;retry:boolean};
  reset():void {this.attempt=undefined;}
  reconcile(instance:string,resolved:boolean,available:readonly string[]):void {
    if(this.attempt&&(this.attempt.instance!==instance||resolved||!available.includes(this.attempt.option)))this.reset();
  }
  get submitting():boolean{return !!this.attempt&&!this.attempt.retry;}
  get retryOption():string|undefined{return this.attempt?.retry?this.attempt.option:undefined;}
  canChoose(instance:string,option:string):boolean{
    return !this.attempt||(this.attempt.instance===instance&&this.attempt.option===option&&this.attempt.retry);
  }
  begin(instance:string,option:string):boolean {
    if(!this.canChoose(instance,option))return false;
    this.attempt={instance,option,retry:false};return true;
  }
  timeout(instance:string,option:string):void {
    if(this.attempt?.instance===instance&&this.attempt.option===option)this.attempt.retry=true;
  }
}
