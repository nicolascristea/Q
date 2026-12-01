import plistlib, uuid
U=lambda: str(uuid.uuid4()).upper()
API='https://kapgnbypoxkmzjwmwtzn.supabase.co/functions/v1/q-api/captures'
OBJ='￼'
def out(u,name): return {'OutputUUID':u,'OutputName':name,'Type':'ActionOutput'}
def att(v): return {'Value':v,'WFSerializationType':'WFTextTokenAttachment'}
def tok(s, atts=None): return {'Value':{'string':s,'attachmentsByRange':atts or {}},'WFSerializationType':'WFTextTokenString'}
INPUT={'Type':'ExtensionInput'}
key_u, type_u, g1, g2 = U(), U(), U(), U()
def post(with_file):
    # `text` carries a shared link or text, `file` a shared image. The file field is only used for images: given a
    # link, Shortcuts tries to download the page to make a file, and Instagram refuses that, so the share fails.
    headers={'Value':{'WFDictionaryFieldValueItems':[{'WFItemType':0,'WFKey':tok('Authorization'),
              'WFValue':tok('Bearer '+OBJ,{'{7, 1}':out(key_u,'Text')})}]},'WFSerializationType':'WFDictionaryFieldValue'}
    items=[{'WFItemType':0,'WFKey':tok('text'),'WFValue':tok(OBJ,{'{0, 1}':INPUT})}]
    if with_file:
        # A file value must be wrapped as a token-attachment parameter state, or Shortcuts asserts on import.
        items.append({'WFItemType':5,'WFKey':tok('file'),'WFValue':{'Value':att(INPUT),'WFSerializationType':'WFTokenAttachmentParameterState'}})
    return {'WFWorkflowActionIdentifier':'is.workflow.actions.downloadurl','WFWorkflowActionParameters':{
        'UUID':U(),'WFURL':API,'WFHTTPMethod':'POST','ShowHeaders':True,'WFHTTPHeaders':headers,
        'WFHTTPBodyType':'Form','WFFormValues':{'Value':{'WFDictionaryFieldValueItems':items},'WFSerializationType':'WFDictionaryFieldValue'}}}
def if_type(grp, name):
    return {'WFWorkflowActionIdentifier':'is.workflow.actions.conditional','WFWorkflowActionParameters':{'GroupingIdentifier':grp,'WFControlFlowMode':0,
        'WFCondition':4,'WFConditionalActionString':name,'WFInput':{'Type':'Variable','Variable':att(out(type_u,'Type'))}}}
def otherwise(grp): return {'WFWorkflowActionIdentifier':'is.workflow.actions.conditional','WFWorkflowActionParameters':{'GroupingIdentifier':grp,'WFControlFlowMode':1}}
def end(grp): return {'WFWorkflowActionIdentifier':'is.workflow.actions.conditional','WFWorkflowActionParameters':{'GroupingIdentifier':grp,'WFControlFlowMode':2,'UUID':U()}}
actions=[
 {'WFWorkflowActionIdentifier':'is.workflow.actions.gettext','WFWorkflowActionParameters':{'UUID':key_u,'WFTextActionText':'PASTE_YOUR_KEY'}},
 {'WFWorkflowActionIdentifier':'is.workflow.actions.getitemtype','WFWorkflowActionParameters':{'UUID':type_u,'WFInput':att(INPUT)}},
 # Screenshots arrive as Image, pictures from Photos as Photo media. Anything else is sent as link or text only.
 if_type(g1,'Image'), post(True), otherwise(g1),
   if_type(g2,'Photo media'), post(True), otherwise(g2), post(False), end(g2),
 end(g1),
 {'WFWorkflowActionIdentifier':'is.workflow.actions.notification','WFWorkflowActionParameters':{'WFNotificationActionTitle':'Sent to Q','WFNotificationActionBody':"It'll be in your pile after the next run.",'WFNotificationActionSound':False}},
]
wf={'WFWorkflowActions':actions,'WFWorkflowClientVersion':'2302.0.4','WFWorkflowMinimumClientVersion':900,'WFWorkflowMinimumClientVersionString':'900',
 'WFWorkflowHasShortcutInputVariables':True,'WFWorkflowHasOutputFallback':False,
 'WFWorkflowIcon':{'WFWorkflowIconStartColor':463140863,'WFWorkflowIconGlyphNumber':59511},
 'WFWorkflowImportQuestions':[{'ActionIndex':0,'Category':'Parameter','DefaultValue':'','ParameterKey':'WFTextActionText',
   'Text':'Paste your Q key. Make it in Q: Settings, Add from your phone, Make a key, Copy key.'}],
 'WFWorkflowInputContentItemClasses':['WFImageContentItem','WFURLContentItem','WFStringContentItem','WFSafariWebPageContentItem'],'WFWorkflowOutputContentItemClasses':[],
 'WFWorkflowTypes':['ActionExtension'],'WFQuickActionSurfaces':[],'WFWorkflowNoInputBehavior':{'Name':'WFWorkflowNoInputBehaviorAskForInput','Parameters':{'ItemClass':'WFImageContentItem'}}}
plistlib.dump(wf,open('Send to Q.shortcut','wb'),fmt=plistlib.FMT_BINARY)
print('ok')
