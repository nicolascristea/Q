# Builds Q's two iPhone shortcuts, unsigned: "Add to your Q.shortcut" (Share sheet) and "Screenshot to your Q.shortcut"
# (Action button or Back Tap). Sign each on a Mac with `shortcuts sign --mode anyone`, then put them in web/public as
# add-to-your-q.shortcut and screenshot-to-your-q.shortcut.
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
KEY_QUESTION='Paste your Q key. On q.selflux.com, open Help and tap the Get the shortcut button: it copies a key for you.'
NOTIFY={'WFWorkflowActionIdentifier':'is.workflow.actions.notification','WFWorkflowActionParameters':{
  'WFNotificationActionTitle':'Added to your Q','WFNotificationActionBody':"It'll show up in a few minutes.",'WFNotificationActionSound':False}}
def get_key(): return {'WFWorkflowActionIdentifier':'is.workflow.actions.gettext','WFWorkflowActionParameters':{'UUID':key_u,'WFTextActionText':'PASTE_YOUR_KEY'}}
def workflow(actions, icon, glyph, **extra):
    wf={'WFWorkflowActions':actions,'WFWorkflowClientVersion':'2302.0.4','WFWorkflowMinimumClientVersion':900,'WFWorkflowMinimumClientVersionString':'900',
     'WFWorkflowHasOutputFallback':False,'WFWorkflowIcon':{'WFWorkflowIconStartColor':icon,'WFWorkflowIconGlyphNumber':glyph},
     'WFWorkflowImportQuestions':[{'ActionIndex':0,'Category':'Parameter','DefaultValue':'','ParameterKey':'WFTextActionText','Text':KEY_QUESTION}],
     'WFWorkflowOutputContentItemClasses':[],'WFQuickActionSurfaces':[]}
    wf.update(extra)
    return wf

# Add to your Q: runs from the Share sheet with whatever was shared.
share=[
 get_key(),
 {'WFWorkflowActionIdentifier':'is.workflow.actions.getitemtype','WFWorkflowActionParameters':{'UUID':type_u,'WFInput':att(INPUT)}},
 # Screenshots arrive as Image, pictures from Photos as Photo media. Anything else is sent as link or text only.
 if_type(g1,'Image'), post(True), otherwise(g1),
   if_type(g2,'Photo media'), post(True), otherwise(g2), post(False), end(g2),
 end(g1),
 NOTIFY,
]
share_wf=workflow(share, 463140863, 59511,
 WFWorkflowHasShortcutInputVariables=True,
 WFWorkflowInputContentItemClasses=['WFImageContentItem','WFURLContentItem','WFStringContentItem','WFSafariWebPageContentItem'],
 WFWorkflowTypes=['ActionExtension'],
 WFWorkflowNoInputBehavior={'Name':'WFWorkflowNoInputBehaviorAskForInput','Parameters':{'ItemClass':'WFImageContentItem'}})

# Screenshot to your Q: takes a screenshot of whatever is on screen and sends it. Made for the Action button or Back Tap.
shot_u=U()
shot=[
 get_key(),
 {'WFWorkflowActionIdentifier':'is.workflow.actions.takescreenshot','WFWorkflowActionParameters':{'UUID':shot_u}},
 {'WFWorkflowActionIdentifier':'is.workflow.actions.downloadurl','WFWorkflowActionParameters':{
   'UUID':U(),'WFURL':API,'WFHTTPMethod':'POST','ShowHeaders':True,
   'WFHTTPHeaders':{'Value':{'WFDictionaryFieldValueItems':[{'WFItemType':0,'WFKey':tok('Authorization'),
     'WFValue':tok('Bearer '+OBJ,{'{7, 1}':out(key_u,'Text')})}]},'WFSerializationType':'WFDictionaryFieldValue'},
   'WFHTTPBodyType':'Form','WFFormValues':{'Value':{'WFDictionaryFieldValueItems':[
     {'WFItemType':5,'WFKey':tok('file'),'WFValue':{'Value':att(out(shot_u,'Screenshot')),'WFSerializationType':'WFTokenAttachmentParameterState'}}]},
     'WFSerializationType':'WFDictionaryFieldValue'}}},
 NOTIFY,
]
shot_wf=workflow(shot, 431817727, 59511, WFWorkflowHasShortcutInputVariables=False, WFWorkflowInputContentItemClasses=[], WFWorkflowTypes=[])

plistlib.dump(share_wf,open('Add to your Q.shortcut','wb'),fmt=plistlib.FMT_BINARY)
plistlib.dump(shot_wf,open('Screenshot to your Q.shortcut','wb'),fmt=plistlib.FMT_BINARY)
print('ok')
